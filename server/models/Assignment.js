const mongoose = require('mongoose');

const assignmentSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, minlength: 3, maxlength: 120 },
    subject: { type: String, required: true, trim: true, minlength: 2, maxlength: 60 },
    description: { type: String, required: true, trim: true, minlength: 10, maxlength: 5000 },
    dueDate: { type: Date, required: true },
    maxMarks: { type: Number, required: true, min: 1, max: 1000 },
    status: { type: String, enum: ['draft', 'published'], default: 'published' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);
assignmentSchema.index({ createdBy: 1, dueDate: 1 });
assignmentSchema.index({ status: 1, dueDate: 1 });

module.exports = mongoose.model('Assignment', assignmentSchema);
