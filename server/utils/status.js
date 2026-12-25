// Status of an assignment from a student's point of view.
exports.studentStatus = (assignment, submission, now = new Date()) => {
  if (submission) return submission.marks !== null && submission.marks !== undefined ? 'graded' : 'submitted';
  return new Date(assignment.dueDate) < now ? 'overdue' : 'pending';
};

exports.escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

exports.paging = (query, defLimit = 10) => {
  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit, 10) || defLimit, 1), 50);
  return { page, limit, skip: (page - 1) * limit };
};
