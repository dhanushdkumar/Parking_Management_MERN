const express = require('express');
const ParkingLot = require('../models/ParkingLot');
const ParkingSlot = require('../models/ParkingSlot');
const { auth, adminAuth, ownerAuth } = require('../middleware/auth');

const router = express.Router();

// Helper function to transform lot object for frontend compatibility
const transformLot = (lot) => {
  const lotObj = lot.toObject ? lot.toObject() : lot;
  return {
    ...lotObj,
    id: lotObj._id.toString(),
    _id: undefined,
  };
};

// Get all lots (with optional filters)
router.get('/', async (req, res) => {
  try {
    const { status, ownerId, lat, lng, radius = 5000 } = req.query;
    let query = {};

    if (status) query.status = status;
    if (ownerId) query.ownerId = ownerId;

    let lots = await ParkingLot.find(query).populate('ownerId', 'name email');

    if (lat && lng) {
      // Geospatial query for nearby lots
      lots = await ParkingLot.find({
        ...query,
        location: {
          $near: {
            $geometry: { type: 'Point', coordinates: [parseFloat(lng), parseFloat(lat)] },
            $maxDistance: parseInt(radius)
          }
        }
      }).populate('ownerId', 'name email');
    }

    // Add available slots count
    const lotsWithAvailability = await Promise.all(lots.map(async (lot) => {
      const totalSlots = await ParkingSlot.countDocuments({ lotId: lot._id });
      const availableSlots = await ParkingSlot.countDocuments({ lotId: lot._id, status: 'FREE' });
      return transformLot({
        ...lot.toObject(),
        availableSlots,
        totalSlots
      });
    }));

    res.json(lotsWithAvailability);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get lot by ID
router.get('/:id', async (req, res) => {
  try {
    const lot = await ParkingLot.findById(req.params.id).populate('ownerId', 'name email');
    if (!lot) {
      return res.status(404).json({ message: 'Lot not found' });
    }
    res.json(transformLot(lot));
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Create lot (owner only)
router.post('/', auth, ownerAuth, async (req, res) => {
  try {
    const { name, address, location, totalSlots, pricePerHour, timings, images } = req.body;
    const lot = new ParkingLot({
      ownerId: req.user._id,
      name,
      address,
      location: { type: 'Point', coordinates: [location.lng, location.lat] },
      totalSlots,
      pricePerHour,
      timings,
      images
    });
    await lot.save();

    // Create slots
    const slots = [];
    for (let i = 1; i <= totalSlots; i++) {
      slots.push({ lotId: lot._id, slotNumber: i });
    }
    await ParkingSlot.insertMany(slots);

    res.status(201).json(transformLot(lot));
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Update lot (owner or admin)
router.put('/:id', auth, async (req, res) => {
  try {
    const lot = await ParkingLot.findById(req.params.id);
    if (!lot) {
      return res.status(404).json({ message: 'Lot not found' });
    }

    if (req.user.role !== 'ADMIN' && lot.ownerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    const updates = req.body;
    if (updates.location) {
      updates.location = { type: 'Point', coordinates: [updates.location.lng, updates.location.lat] };
    }

    const updatedLot = await ParkingLot.findByIdAndUpdate(req.params.id, updates, { new: true });
    res.json(transformLot(updatedLot));
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Approve/Reject lot (admin only)
router.patch('/:id/status', auth, adminAuth, async (req, res) => {
  try {
    console.log('Updating lot status:', req.params.id, req.body);
    const { status, rejectionReason } = req.body;
    const update = { status };
    if (status === 'REJECTED') update.rejectionReason = rejectionReason;

    const lot = await ParkingLot.findByIdAndUpdate(req.params.id, update, { new: true }).populate('ownerId', 'name email');
    if (!lot) {
      console.log('Lot not found:', req.params.id);
      return res.status(404).json({ message: 'Lot not found' });
    }
    console.log('Lot updated successfully:', lot._id);

    // Emit socket event to notify the owner
    const io = req.app.get('io');
    if (io && lot.ownerId) {
      io.to(lot.ownerId._id.toString()).emit('lotStatusUpdate', {
        lotId: lot._id.toString(),
        status: lot.status,
        lotName: lot.name,
        rejectionReason: lot.rejectionReason,
        ownerId: lot.ownerId._id.toString()
      });
      console.log(`Emitted lotStatusUpdate to owner ${lot.ownerId._id}:`, {
        lotId: lot._id.toString(),
        status: lot.status,
        lotName: lot.name,
        rejectionReason: lot.rejectionReason,
        ownerId: lot.ownerId._id.toString()
      });
    }

    res.json(transformLot(lot));
  } catch (error) {
    console.error('Error updating lot status:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Delete lot (owner or admin)
router.delete('/:id', auth, async (req, res) => {
  try {
    const lot = await ParkingLot.findById(req.params.id);
    if (!lot) {
      return res.status(404).json({ message: 'Lot not found' });
    }

    if (req.user.role !== 'ADMIN' && lot.ownerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    await ParkingLot.findByIdAndDelete(req.params.id);
    await ParkingSlot.deleteMany({ lotId: req.params.id });
    res.json({ message: 'Lot deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
