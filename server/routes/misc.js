const router = require('express').Router();
const mongoose = require('mongoose');
const Assignment = require('../models/Assignment');
const Submission = require('../models/Submission');
const User = require('../models/User');
const Notification = require('../models/Notification');
const AuditLog = require('../models/AuditLog');
const { protect, authorize } = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');
const HttpError = require('../utils/httpError');
const { studentStatus, paging } = require('../utils/status');

router.use(protect);

// ---------- Dashboard ----------
router.get('/dashboard', asyncHandler(async (req, res) => {
  if (req.user.role === 'student') {
    const assignments = await Assignment.find({ status: 'published' }).sort({ dueDate: 1 }).lean();
    const subs = await Submission.find({ student: req.user._id }).lean();
    const map = new Map(subs.map((s) => [String(s.assignment), s]));
    const stats = { total: assignments.length, pending: 0, submitted: 0, graded: 0, overdue: 0 };
    const upcoming = [];
    for (const a of assignments) {
      const st = studentStatus(a, map.get(String(a._id)));
      stats[st] += 1;
      if (st === 'pending' && upcoming.length < 5) upcoming.push({ _id: a._id, title: a.title, subject: a.subject, dueDate: a.dueDate });
    }
    const byId = new Map(assignments.map((a) => [String(a._id), a]));
    const graded = subs.filter((s) => s.marks !== null && byId.has(String(s.assignment)));
    const recentResults = graded
      .sort((x, y) => new Date(y.gradedAt) - new Date(x.gradedAt)).slice(0, 5)
      .map((s) => ({ assignmentId: s.assignment, title: byId.get(String(s.assignment)).title, marks: s.marks, maxMarks: byId.get(String(s.assignment)).maxMarks }));
    const totalPct = graded.reduce((sum, s) => sum + (s.marks / byId.get(String(s.assignment)).maxMarks) * 100, 0);
    return res.json({ role: 'student', stats, upcoming, recentResults, averagePercent: graded.length ? Math.round(totalPct / graded.length) : null });
  }

  const [assignments, totalStudents] = await Promise.all([
    Assignment.find({ createdBy: req.user._id }).sort({ dueDate: 1 }).lean(),
    User.countDocuments({ role: 'student' }),
  ]);
  const ids = assignments.map((a) => a._id);
  const counts = await Submission.aggregate([
    { $match: { assignment: { $in: ids } } },
    { $group: { _id: '$assignment', submitted: { $sum: 1 }, graded: { $sum: { $cond: [{ $ne: ['$marks', null] }, 1, 0] } } } },
  ]);
  const map = new Map(counts.map((c) => [String(c._id), c]));
  const perAssignment = assignments.filter((a) => a.status === 'published').map((a) => ({
    _id: a._id, title: a.title, dueDate: a.dueDate,
    submitted: map.get(String(a._id))?.submitted || 0, graded: map.get(String(a._id))?.graded || 0,
  }));
  const totalSubmissions = counts.reduce((s, c) => s + c.submitted, 0);
  const totalGraded = counts.reduce((s, c) => s + c.graded, 0);
  res.json({
    role: 'faculty', totalStudents,
    stats: {
      assignments: assignments.length,
      published: assignments.filter((a) => a.status === 'published').length,
      submissions: totalSubmissions, toGrade: totalSubmissions - totalGraded,
    },
    perAssignment: perAssignment.slice(-8),
  });
}));

// ---------- Notifications ----------
router.get('/notifications', asyncHandler(async (req, res) => {
  const [items, unread] = await Promise.all([
    Notification.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(50).lean(),
    Notification.countDocuments({ user: req.user._id, read: false }),
  ]);
  res.json({ items, unread });
}));

router.put('/notifications/read-all', asyncHandler(async (req, res) => {
  await Notification.updateMany({ user: req.user._id, read: false }, { read: true });
  res.json({ message: 'All notifications marked as read' });
}));

router.put('/notifications/:id/read', asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new HttpError(404, 'Notification not found');
  const n = await Notification.findOneAndUpdate({ _id: req.params.id, user: req.user._id }, { read: true }, { new: true });
  if (!n) throw new HttpError(404, 'Notification not found');
  res.json({ notification: n });
}));

// ---------- Audit log (faculty only) ----------
router.get('/audit', authorize('faculty'), asyncHandler(async (req, res) => {
  const { page, limit, skip } = paging(req.query, 15);
  const [items, total] = await Promise.all([
    AuditLog.find().sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    AuditLog.countDocuments(),
  ]);
  res.json({ items, total, page, pages: Math.max(Math.ceil(total / limit), 1) });
}));

module.exports = router;
