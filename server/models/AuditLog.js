const mongoose = require('mongoose');

const auditSchema = new mongoose.Schema(
  {
    actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    actorName: String,
    action: { type: String, required: true },
    entity: String,
    entityId: String,
    details: { type: String, maxlength: 300 },
  },
  { timestamps: true }
);
auditSchema.index({ createdAt: -1 });

module.exports = mongoose.model('AuditLog', auditSchema);
