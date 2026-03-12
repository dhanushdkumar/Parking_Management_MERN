const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  recipientId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  type: { type: String, required: true },
  message: { type: String, required: true },
  status: { type: String, enum: ['READ', 'UNREAD'], default: 'UNREAD' },
}, { timestamps: true });

module.exports = mongoose.model('Notification', notificationSchema);
