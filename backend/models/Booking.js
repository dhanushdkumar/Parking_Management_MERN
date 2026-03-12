const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  slotId: { type: mongoose.Schema.Types.ObjectId, ref: 'ParkingSlot', required: true },
  lotId: { type: mongoose.Schema.Types.ObjectId, ref: 'ParkingLot', required: true },
  startTime: { type: Date, required: true },
  endTime: { type: Date, required: true },
  status: { type: String, enum: ['CONFIRMED', 'CANCELLED', 'COMPLETED'], default: 'CONFIRMED' },
  bookingMode: { type: String, enum: ['ONLINE', 'OFFLINE'], default: 'ONLINE' },
  paymentStatus: { type: String, enum: ['PENDING', 'PAID', 'NOT_REQUIRED'], default: 'PENDING' },
  customerName: { type: String },
  customerContact: { type: String },
}, { timestamps: true });

module.exports = mongoose.model('Booking', bookingSchema);
