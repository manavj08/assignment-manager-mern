const router = require('express').Router();
const mongoose = require('mongoose');
const Assignment = require('../models/Assignment');
const Submission = require('../models/Submission');
const User = require('../models/User');
const { protect, authorize } = require('../middleware/auth');
const { upload, removeFile } = require('../config/upload');
const asyncHandler = require('../utils/asyncHandler');
const HttpError = require('../utils/httpError');
const { audit, notify } = require('../utils/audit');
const { toCsv } = require('../utils/csv');
const { studentStatus, escapeRegex, paging } = require('../utils/status');

router.use(protect);

router.param('id', (req, res, next, id) =>
  mongoose.isValidObjectId(id) ? next() : next(new HttpError(404, 'Assignment not found')));

const same = (a, b) => String(a) === String(b);

function parseAssignment(b, { creating }) {
  const title = String(b.title || '').trim();
  const subject = String(b.subject || '').trim();
  const description = String(b.description || '').trim();
  const maxMarks = Number(b.maxMarks);
  const dueDate = new Date(b.dueDate);
  const status = b.status || 'published';
  const errors = [];
  if (title.length < 3 || title.length > 120) errors.push('Title must be 3-120 characters');
  if (subject.length < 2 || subject.length > 60) errors.push('Subject must be 2-60 characters');
  if (description.length < 10 || description.length > 5000) errors.push('Description must be 10-5000 characters');
  if (!Number.isInteger(maxMarks) || maxMarks < 1 || maxMarks > 1000) errors.push('Maximum marks must be a whole number from 1 to 1000');
  if (Number.isNaN(dueDate.getTime())) errors.push('A valid due date is required');
  else if (creating && dueDate <= new Date()) errors.push('Due date must be in the future');
  if (!['draft', 'published'].includes(status)) errors.push('Status must be draft or published');
  if (errors.length) throw new HttpError(400, errors.join('. '), errors);
  return { title, subject, description, maxMarks, dueDate, status };
}

const publicSubmission = (s) => s && {
  ...s,
  file: s.file && s.file.originalName ? { originalName: s.file.originalName, size: s.file.size } : null,
};

async function loadOwned(req) {
  const a = await Assignment.findById(req.params.id);
  if (!a) throw new HttpError(404, 'Assignment not found');
  if (!same(a.createdBy, req.user._id)) throw new HttpError(403, 'This assignment belongs to another faculty member');
  return a;
}

const notifyStudents = async (a) => {
  const students = await User.find({ role: 'student' }).select('_id').lean();
  await notify(students.map((s) => s._id), `New assignment: ${a.title} (${a.subject})`, `/assignments/${a._id}`);
};

// ---------- List (search / filter / sort / pagination) ----------
router.get('/', asyncHandler(async (req, res) => {
  const { q, status, sort } = req.query;
  const { page, limit, skip } = paging(req.query);
  const filter = {};
  if (q) {
    const rx = new RegExp(escapeRegex(String(q).slice(0, 60)), 'i');
    filter.$or = [{ title: rx }, { subject: rx }];
  }
  const order = sort === 'newest' ? { createdAt: -1 } : { dueDate: 1 };

  if (req.user.role === 'faculty') {
    filter.createdBy = req.user._id;
    if (['draft', 'published'].includes(status)) filter.status = status;
    const [items, total] = await Promise.all([
      Assignment.find(filter).sort(order).skip(skip).limit(limit).lean(),
      Assignment.countDocuments(filter),
    ]);
    const counts = await Submission.aggregate([
      { $match: { assignment: { $in: items.map((i) => i._id) } } },
      { $group: { _id: '$assignment', submitted: { $sum: 1 }, graded: { $sum: { $cond: [{ $ne: ['$marks', null] }, 1, 0] } } } },
    ]);
    const map = new Map(counts.map((c) => [String(c._id), c]));
    return res.json({
      items: items.map((i) => ({ ...i, submitted: map.get(String(i._id))?.submitted || 0, graded: map.get(String(i._id))?.graded || 0 })),
      total, page, pages: Math.max(Math.ceil(total / limit), 1),
    });
  }

  // Student: only published assignments; status is computed per student, so filter then paginate.
  filter.status = 'published';
  const all = await Assignment.find(filter).sort(order).populate('createdBy', 'name').lean();
  const subs = await Submission.find({ student: req.user._id, assignment: { $in: all.map((a) => a._id) } }).lean();
  const subMap = new Map(subs.map((s) => [String(s.assignment), s]));
  let items = all.map((a) => {
    const s = subMap.get(String(a._id));
    return { ...a, myStatus: studentStatus(a, s), myMarks: s ? s.marks : null };
  });
  if (['pending', 'submitted', 'graded', 'overdue'].includes(status)) items = items.filter((i) => i.myStatus === status);
  const total = items.length;
  res.json({ items: items.slice(skip, skip + limit), total, page, pages: Math.max(Math.ceil(total / limit), 1) });
}));

// ---------- Create ----------
router.post('/', authorize('faculty'), asyncHandler(async (req, res) => {
  const data = parseAssignment(req.body, { creating: true });
  const a = await Assignment.create({ ...data, createdBy: req.user._id });
  if (a.status === 'published') await notifyStudents(a);
  await audit(req.user, 'create', 'assignment', a._id, `Created "${a.title}"`);
  res.status(201).json({ assignment: a });
}));

// ---------- Read one ----------
router.get('/:id', asyncHandler(async (req, res) => {
  const a = await Assignment.findById(req.params.id).populate('createdBy', 'name email').lean();
  if (!a) throw new HttpError(404, 'Assignment not found');
  if (req.user.role === 'faculty') {
    if (!same(a.createdBy._id, req.user._id)) throw new HttpError(403, 'This assignment belongs to another faculty member');
    return res.json({ assignment: a });
  }
  if (a.status !== 'published') throw new HttpError(404, 'Assignment not found');
  const s = await Submission.findOne({ assignment: a._id, student: req.user._id }).lean();
  res.json({ assignment: a, mySubmission: publicSubmission(s) || null, myStatus: studentStatus(a, s) });
}));

// ---------- Update ----------
router.put('/:id', authorize('faculty'), asyncHandler(async (req, res) => {
  const a = await loadOwned(req);
  const data = parseAssignment(req.body, { creating: false });
  if (data.maxMarks < a.maxMarks) {
    const over = await Submission.exists({ assignment: a._id, marks: { $gt: data.maxMarks } });
    if (over) throw new HttpError(400, 'Some students already have marks above the new maximum');
  }
  const wasDraft = a.status === 'draft';
  Object.assign(a, data);
  await a.save();
  if (wasDraft && a.status === 'published') await notifyStudents(a);
  await audit(req.user, 'update', 'assignment', a._id, `Updated "${a.title}"`);
  res.json({ assignment: a });
}));

// ---------- Delete (also removes submissions and uploaded files) ----------
router.delete('/:id', authorize('faculty'), asyncHandler(async (req, res) => {
  const a = await loadOwned(req);
  const subs = await Submission.find({ assignment: a._id }).select('file').lean();
  subs.forEach((s) => removeFile(s.file && s.file.storedName));
  await Submission.deleteMany({ assignment: a._id });
  await a.deleteOne();
  await audit(req.user, 'delete', 'assignment', a._id, `Deleted "${a.title}" and ${subs.length} submission(s)`);
  res.json({ message: 'Assignment deleted' });
}));

// ---------- Student submits / resubmits ----------
router.post('/:id/submission', authorize('student'), upload.single('file'), asyncHandler(async (req, res) => {
  try {
    const a = await Assignment.findById(req.params.id);
    if (!a || a.status !== 'published') throw new HttpError(404, 'Assignment not found');
    const text = String(req.body.text || '').trim();
    if (text.length > 10000) throw new HttpError(400, 'Text answer is too long (max 10000 characters)');
    let sub = await Submission.findOne({ assignment: a._id, student: req.user._id });
    if (sub && sub.marks !== null) throw new HttpError(400, 'This submission is already graded and cannot be changed');
    if (!text && !req.file && !(sub && sub.file && sub.file.storedName))
      throw new HttpError(400, 'Please enter a text answer or attach a file');

    const now = new Date();
    const isNew = !sub;
    if (!sub) sub = new Submission({ assignment: a._id, student: req.user._id });
    sub.text = text;
    sub.submittedAt = now;
    sub.isLate = now > a.dueDate;
    const oldFile = sub.file && sub.file.storedName;
    if (req.file) sub.file = { originalName: req.file.originalname, storedName: req.file.filename, size: req.file.size };
    await sub.save();
    if (req.file && oldFile) removeFile(oldFile);

    await notify(a.createdBy, `${req.user.name} ${isNew ? 'submitted' : 'updated'} "${a.title}"${sub.isLate ? ' (late)' : ''}`, `/assignments/${a._id}`);
    await audit(req.user, isNew ? 'submit' : 'resubmit', 'submission', sub._id, `"${a.title}"${sub.isLate ? ' - late' : ''}`);
    res.status(isNew ? 201 : 200).json({ submission: publicSubmission(sub.toObject()) });
  } catch (e) {
    if (req.file) removeFile(req.file.filename);
    throw e;
  }
}));

// ---------- Faculty: submissions list ----------
router.get('/:id/submissions', authorize('faculty'), asyncHandler(async (req, res) => {
  const a = await loadOwned(req);
  const [subs, students] = await Promise.all([
    Submission.find({ assignment: a._id }).populate('student', 'name email').sort({ submittedAt: 1 }).lean(),
    User.find({ role: 'student' }).select('name email').sort({ name: 1 }).lean(),
  ]);
  const done = new Set(subs.map((s) => String(s.student._id)));
  res.json({
    assignment: a,
    submissions: subs.map(publicSubmission),
    pendingStudents: students.filter((s) => !done.has(String(s._id))),
    totalStudents: students.length,
  });
}));

// ---------- Faculty: CSV export ----------
router.get('/:id/submissions/export', authorize('faculty'), asyncHandler(async (req, res) => {
  const a = await loadOwned(req);
  const [subs, students] = await Promise.all([
    Submission.find({ assignment: a._id }).populate('student', 'name email').lean(),
    User.find({ role: 'student' }).select('name email').sort({ name: 1 }).lean(),
  ]);
  const byStudent = new Map(subs.map((s) => [String(s.student._id), s]));
  const rows = students.map((st) => {
    const s = byStudent.get(String(st._id));
    return {
      name: st.name, email: st.email,
      status: !s ? 'Not submitted' : s.marks !== null ? 'Graded' : 'Submitted',
      submittedAt: s ? new Date(s.submittedAt).toISOString() : '',
      late: s ? (s.isLate ? 'Yes' : 'No') : '',
      marks: s && s.marks !== null ? s.marks : '', maxMarks: a.maxMarks, feedback: s ? s.feedback : '',
    };
  });
  const csv = toCsv([
    { key: 'name', label: 'Student' }, { key: 'email', label: 'Email' }, { key: 'status', label: 'Status' },
    { key: 'submittedAt', label: 'Submitted At' }, { key: 'late', label: 'Late' },
    { key: 'marks', label: 'Marks' }, { key: 'maxMarks', label: 'Max Marks' }, { key: 'feedback', label: 'Feedback' },
  ], rows);
  const safeName = a.title.replace(/[^a-z0-9]+/gi, '_').slice(0, 40) || 'assignment';
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${safeName}_results.csv"`);
  await audit(req.user, 'export', 'assignment', a._id, `Exported results for "${a.title}"`);
  res.send(csv);
}));

module.exports = router;
