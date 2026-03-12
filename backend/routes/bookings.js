const express = require('express');
const Booking = require('../models/Booking');
const ParkingSlot = require('../models/ParkingSlot');
const { auth, ownerAuth } = require('../middleware/auth');

const router = express.Router();

// Helper function to transform booking object for frontend compatibility
const transformBooking = (booking) => {
  const bookingObj = booking.toObject ? booking.toObject() : booking;
  return {
    ...bookingObj,
    id: bookingObj._id.toString(),
    _id: undefined,
    userId: bookingObj.userId.toString(),
    ownerId: bookingObj.ownerId.toString(),
    slotId: bookingObj.slotId.toString(),
    lotId: bookingObj.lotId.toString()
  };
};

// Get io instance from app
const getIo = (req) => req.app.get('io');

// Get bookings for user or owner
router.get('/', auth, async (req, res) => {
  try {
    let query = {};
    if (req.user.role === 'USER') {
      query.userId = req.user._id;
    } else if (req.user.role === 'OWNER') {
      query.ownerId = req.user._id;
    }

    const bookings = await Booking.find(query)
      .populate('userId', 'name email')
      .populate('slotId')
      .populate('lotId', 'name address')
      .sort({ createdAt: -1 });
    const transformedBookings = bookings.map(transformBooking);
    res.json(transformedBookings);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get booking by ID
router.get('/:id', auth, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('userId', 'name email')
      .populate('slotId')
      .populate('lotId', 'name address');

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    // Check authorization
    if (req.user.role === 'USER' && booking.userId._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }
    if (req.user.role === 'OWNER' && booking.ownerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    res.json(booking);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Create booking
router.post('/', auth, async (req, res) => {
  try {
    const { slotId, startTime, endTime, customerName, customerContact } = req.body;

    const slot = await ParkingSlot.findById(slotId).populate('lotId');
    if (!slot) {
      return res.status(404).json({ message: 'Slot not found' });
    }

    if (slot.status !== 'FREE') {
      return res.status(400).json({ message: 'Slot not available' });
    }

    // Check for conflicting bookings
    const conflictingBooking = await Booking.findOne({
      slotId,
      status: { $in: ['CONFIRMED'] },
      $or: [
        { startTime: { $lt: new Date(endTime), $gte: new Date(startTime) } },
        { endTime: { $gt: new Date(startTime), $lte: new Date(endTime) } },
        { $and: [{ startTime: { $lte: new Date(startTime) } }, { endTime: { $gte: new Date(endTime) } }] }
      ]
    });

    if (conflictingBooking) {
      return res.status(400).json({ message: 'Slot already booked for this time' });
    }

    const booking = new Booking({
      userId: req.user._id,
      ownerId: slot.lotId.ownerId,
      slotId,
      lotId: slot.lotId._id,
      startTime,
      endTime,
      customerName: customerName || req.user.name,
      customerContact: customerContact || req.user.phone
    });

    await booking.save();

    // Update slot status
    await ParkingSlot.findByIdAndUpdate(slotId, { status: 'OCCUPIED' });

    // Emit real-time updates
    const io = getIo(req);
    io.to(booking.userId.toString()).emit('bookingCreated', booking);
    io.to(booking.ownerId.toString()).emit('bookingCreated', booking);
    io.emit('slotUpdated', { slotId, status: 'OCCUPIED' });

    res.status(201).json(transformBooking(booking));
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Update booking status
router.put('/:id', auth, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id).populate('slotId');
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    // Check authorization
    if (req.user.role === 'USER' && booking.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }
    if (req.user.role === 'OWNER' && booking.ownerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    const { status, paymentStatus } = req.body;
    const updatedBooking = await Booking.findByIdAndUpdate(req.params.id, { status, paymentStatus }, { new: true });

    // Update slot status based on booking status
    if (status === 'COMPLETED' || status === 'CANCELLED') {
      await ParkingSlot.findByIdAndUpdate(booking.slotId._id, { status: 'FREE' });
    }

    // Emit real-time updates
    const io = getIo(req);
    io.to(booking.userId.toString()).emit('bookingUpdated', updatedBooking);
    io.to(booking.ownerId.toString()).emit('bookingUpdated', updatedBooking);
    if (status === 'COMPLETED' || status === 'CANCELLED') {
      io.emit('slotUpdated', { slotId: booking.slotId._id, status: 'FREE' });
    }

    res.json(transformBooking(updatedBooking));
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Delete booking (admin only)
router.delete('/:id', auth, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    await Booking.findByIdAndDelete(req.params.id);
    res.json({ message: 'Booking deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
