const express = require('express');
const ParkingSlot = require('../models/ParkingSlot');
const ParkingLot = require('../models/ParkingLot');
const { auth, ownerAuth } = require('../middleware/auth');

const router = express.Router();

// Helper function to transform slot object for frontend compatibility
const transformSlot = (slot) => {
  const slotObj = slot.toObject ? slot.toObject() : slot;
  return {
    ...slotObj,
    id: slotObj._id.toString(),
    _id: undefined,
    lotId: slotObj.lotId.toString()
  };
};

// Get all slots (for admin or general use)
router.get('/', async (req, res) => {
  try {
    const slots = await ParkingSlot.find();
    const transformedSlots = slots.map(transformSlot);
    res.json(transformedSlots);
  } catch (error) {
    console.error('Error fetching slots:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get slots by lot ID
router.get('/lot/:lotId', async (req, res) => {
  try {
    const slots = await ParkingSlot.find({ lotId: req.params.lotId });
    const transformedSlots = slots.map(transformSlot);
    res.json(transformedSlots);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get slot by ID
router.get('/:id', async (req, res) => {
  try {
    const slot = await ParkingSlot.findById(req.params.id).populate('lotId');
    if (!slot) {
      return res.status(404).json({ message: 'Slot not found' });
    }
    res.json(transformSlot(slot));
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Update slot status (owner only)
router.put('/:id', auth, ownerAuth, async (req, res) => {
  try {
    const slot = await ParkingSlot.findById(req.params.id).populate('lotId');
    if (!slot) {
      return res.status(404).json({ message: 'Slot not found' });
    }

    if (slot.lotId.ownerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    const { status, slotType } = req.body;
    const updatedSlot = await ParkingSlot.findByIdAndUpdate(req.params.id, { status, slotType }, { new: true });
    res.json(transformSlot(updatedSlot));
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
