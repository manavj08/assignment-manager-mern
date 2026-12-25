const AuditLog = require('../models/AuditLog');
const Notification = require('../models/Notification');

// Never let logging/notification failures break the main request.
exports.audit = async (actor, action, entity, entityId, details = '') => {
  try {
    await AuditLog.create({ actor: actor._id, actorName: actor.name, action, entity, entityId: String(entityId || ''), details });
  } catch (e) {
    console.error('Audit log failed:', e.message);
  }
};

exports.notify = async (userIds, message, link = '') => {
  try {
    const ids = [].concat(userIds);
    if (ids.length) await Notification.insertMany(ids.map((user) => ({ user, message, link })));
  } catch (e) {
    console.error('Notification failed:', e.message);
  }
};
