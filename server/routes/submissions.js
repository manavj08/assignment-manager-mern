const router = require('express').Router();
const mongoose = require('mongoose');
const path = require('path');
const Submission = require('../models/Submission');
const { protect, authorize } = require('../middleware/auth');
const { UPLOAD_DIR } = require('../config/upload');
const asyncHandler = require('../utils/asyncHandler');
const HttpError = require('../utils/httpError');
const { audit, notify } = require('../utils/audit');

router.use(protect);
router.param('id', (req, res, next, id) =>
  mongoose.isValidObjectId(id) ? next() : next(new HttpError(404, 'Submission not found')));

const same = (a, b) => String(a) === String(b);

// Faculty grades a submission (only for assignments they own).
router.put('/:id/grade', authorize('faculty'), asyncHandler(async (req, res) => {
  const sub = await Submission.findById(req.params.id).populate('assignment');
  if (!sub) throw new HttpError(404, 'Submission not found');
  if (!same(sub.assignment.createdBy, req.user._id)) throw new HttpError(403, 'You can only grade your own assignments');
  const { marks, feedback } = req.body;
  const m = Number(marks);
  if (marks === '' || marks === null || marks === undefined || !Number.isFinite(m) || m < 0 || m > sub.assignment.maxMarks)
    throw new HttpError(400, `Marks must be a number from 0 to ${sub.assignment.maxMarks}`);
  const fb = String(feedback || '').trim();
  if (fb.length > 2000) throw new HttpError(400, 'Feedback is too long (max 2000 characters)');
  sub.marks = m;
  sub.feedback = fb;
  sub.gradedAt = new Date();
  sub.gradedBy = req.user._id;
  await sub.save();
  await notify(sub.student, `Your "${sub.assignment.title}" was graded: ${m}/${sub.assignment.maxMarks}`, `/assignments/${sub.assignment._id}`);
  await audit(req.user, 'grade', 'submission', sub._id, `Graded "${sub.assignment.title}" ${m}/${sub.assignment.maxMarks}`);
  res.json({ submission: { _id: sub._id, marks: sub.marks, feedback: sub.feedback, gradedAt: sub.gradedAt } });
}));

// Download an uploaded file: only the owning student or the assignment's faculty.
router.get('/:id/file', asyncHandler(async (req, res) => {
  const sub = await Submission.findById(req.params.id).populate('assignment', 'createdBy');
  if (!sub || !sub.file || !sub.file.storedName) throw new HttpError(404, 'File not found');
  const allowed = req.user.role === 'faculty' ? same(sub.assignment.createdBy, req.user._id) : same(sub.student, req.user._id);
  if (!allowed) throw new HttpError(403, 'You do not have access to this file');
  res.download(path.join(UPLOAD_DIR, path.basename(sub.file.storedName)), sub.file.originalName);
}));

module.exports = router;
