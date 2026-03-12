const mongoose = require('mongoose');

const parkingSlotSchema = new mongoose.Schema({
  lotId: { type: mongoose.Schema.Types.ObjectId, ref: 'ParkingLot', required: true },
  slotNumber: { type: Number, required: true },
  slotType: { type: String, enum: ['REGULAR', 'COMPACT', 'LARGE', 'DISABLED'], default: 'REGULAR' },
  status: { type: String, enum: ['FREE', 'OCCUPIED', 'MAINTENANCE'], default: 'FREE' },
}, { timestamps: true });

module.exports = mongoose.model('ParkingSlot', parkingSlotSchema);
