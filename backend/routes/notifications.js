const express = require('express');
const Notification = require('../models/Notification');
const { auth } = require('../middleware/auth');

const router = express.Router();

// Get io instance from app
const getIo = (req) => req.app.get('io');

// Get notifications for user
router.get('/', auth, async (req, res) => {
  try {
    const notifications = await Notification.find({ recipientId: req.user._id }).sort({ createdAt: -1 });
    res.json(notifications);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Mark notification as read
router.put('/:id/read', auth, async (req, res) => {
  try {
    const notification = await Notification.findById(req.params.id);
    if (!notification) {
      return res.status(404).json({ message: 'Notification not found' });
    }

    if (notification.recipientId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    const updatedNotification = await Notification.findByIdAndUpdate(req.params.id, { status: 'READ' }, { new: true });
    res.json(updatedNotification);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Create notification (internal use)
router.post('/', auth, async (req, res) => {
  try {
    const { recipientId, type, message } = req.body;
    const notification = new Notification({ recipientId, type, message });
    await notification.save();

    // Emit real-time notification
    const io = getIo(req);
    io.to(recipientId).emit('notification', notification);

    res.status(201).json(notification);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
