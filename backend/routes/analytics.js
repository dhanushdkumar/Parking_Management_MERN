const express = require('express');
const Booking = require('../models/Booking');
const ParkingLot = require('../models/ParkingLot');
const Feedback = require('../models/Feedback');
const { auth, adminAuth } = require('../middleware/auth');

const router = express.Router();

// Get analytics (admin only)
router.get('/', auth, adminAuth, async (req, res) => {
  try {
    const totalUsers = await require('../models/User').countDocuments();
    const totalLots = await ParkingLot.countDocuments();
    const totalBookings = await Booking.countDocuments();
    const totalRevenue = await Booking.aggregate([
      { $match: { paymentStatus: 'PAID' } },
      {
        $lookup: {
          from: 'parkinglots',
          localField: 'lotId',
          foreignField: '_id',
          as: 'lot'
        }
      },
      { $unwind: '$lot' },
      {
        $group: {
          _id: null,
          total: {
            $sum: {
              $multiply: [
                { $divide: [{ $subtract: ['$endTime', '$startTime'] }, 1000 * 60 * 60] },
                '$lot.pricePerHour'
              ]
            }
          }
        }
      }
    ]);

    const avgRating = await Feedback.aggregate([
      { $group: { _id: null, avgRating: { $avg: '$rating' } } }
    ]);

    res.json({
      totalUsers,
      totalLots,
      totalBookings,
      totalRevenue: totalRevenue[0]?.total || 0,
      avgRating: avgRating[0]?.avgRating || 0
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
