const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const http = require('http');
const socketIo = require('socket.io');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: ["http://localhost:3000", "http://localhost:5173", "http://localhost:5174"],
    methods: ["GET", "POST"]
  }
});

// Middleware
app.use(cors());
app.use(express.json());

// MongoDB connection
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/smart-parking', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(async () => {
  console.log('MongoDB connected');
  // Seed initial data
  await seedDatabase();
})
.catch(err => console.error('MongoDB connection error:', err));

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/lots', require('./routes/lots'));
app.use('/api/slots', require('./routes/slots'));
app.use('/api/bookings', require('./routes/bookings'));
app.use('/api/notifications', require('./routes/notifications'));
app.use('/api/analytics', require('./routes/analytics'));

// Socket.IO connection handling
io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  socket.on('join', (userId) => {
    socket.join(userId);
    console.log(`User ${userId} joined room`);
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

// Make io accessible in routes
app.set('io', io);

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

// Seed database function
async function seedDatabase() {
  try {
    const User = require('./models/User');
    const ParkingLot = require('./models/ParkingLot');
    const ParkingSlot = require('./models/ParkingSlot');
    const Booking = require('./models/Booking');
    const Feedback = require('./models/Feedback');
    const Notification = require('./models/Notification');

    // Check if data already exists
    const existingUsers = await User.find();
    if (existingUsers.length > 0) {
      console.log('Database already seeded');
      return;
    }

    console.log('Seeding database...');

    // Seed users
    const users = [
      {
        name: 'Admin User',
        email: 'admin@parking.com',
        password: await bcrypt.hash('admin123', 10),
        role: 'ADMIN',
        phone: '+1234567890',
      },
      {
        name: 'John Owner',
        email: 'owner@parking.com',
        password: await bcrypt.hash('owner123', 10),
        role: 'OWNER',
        phone: '+1234567891',
      },
      {
        name: 'Sarah Manager',
        email: 'sarah@parking.com',
        password: await bcrypt.hash('owner123', 10),
        role: 'OWNER',
        phone: '+1234567892',
      },
      {
        name: 'Mike Driver',
        email: 'user@parking.com',
        password: await bcrypt.hash('user123', 10),
        role: 'USER',
        phone: '+1234567893',
      },
      {
        name: 'Emma Johnson',
        email: 'emma@parking.com',
        password: await bcrypt.hash('user123', 10),
        role: 'USER',
        phone: '+1234567894',
      },
    ];

    const createdUsers = await User.insertMany(users);
    console.log('Users seeded');

    // Seed parking lots
    const lots = [
      {
        ownerId: createdUsers[1]._id, // John Owner
        name: 'Downtown Parking Plaza',
        address: '123 Main Street, Downtown',
        location: { lat: 40.7128, lng: -74.0060 },
        totalSlots: 50,
        pricePerHour: 5,
        timings: '24/7',
        status: 'APPROVED',
      },
      {
        ownerId: createdUsers[1]._id, // John Owner
        name: 'City Center Garage',
        address: '456 Oak Avenue, City Center',
        location: { lat: 40.7580, lng: -73.9855 },
        totalSlots: 100,
        pricePerHour: 8,
        timings: '6:00 AM - 10:00 PM',
        status: 'APPROVED',
      },
      {
        ownerId: createdUsers[2]._id, // Sarah Manager
        name: 'Airport Parking Hub',
        address: '789 Airport Road',
        location: { lat: 40.6413, lng: -73.7781 },
        totalSlots: 200,
        pricePerHour: 3,
        timings: '24/7',
        status: 'APPROVED',
      },
      {
        ownerId: createdUsers[2]._id, // Sarah Manager
        name: 'Shopping Mall Parking',
        address: '321 Mall Boulevard',
        location: { lat: 40.7489, lng: -73.9680 },
        totalSlots: 75,
        pricePerHour: 4,
        timings: '8:00 AM - 11:00 PM',
        status: 'PENDING',
      },
    ];

    const createdLots = await ParkingLot.insertMany(lots);
    console.log('Parking lots seeded');

    // Seed parking slots
    const slots = [];
    createdLots.forEach((lot) => {
      for (let i = 1; i <= lot.totalSlots; i++) {
        const slotType =
          i <= 5 ? 'DISABLED' :
          i <= 15 ? 'COMPACT' :
          i <= 25 ? 'LARGE' :
          'REGULAR';

        const status = Math.random() > 0.7 ? 'OCCUPIED' : 'FREE';

        slots.push({
          lotId: lot._id,
          slotNumber: i,
          slotType,
          status,
        });
      }
    });

    await ParkingSlot.insertMany(slots);
    console.log('Parking slots seeded');

    // Seed bookings
    const bookings = [
      {
        userId: createdUsers[3]._id, // Mike Driver
        slotId: slots.find(s => s.lotId.equals(createdLots[0]._id) && s.slotNumber === 1)._id,
        lotId: createdLots[0]._id,
        startTime: new Date(Date.now() - 2 * 60 * 60 * 1000),
        endTime: new Date(Date.now() + 2 * 60 * 60 * 1000),
        status: 'CONFIRMED',
        bookingMode: 'ONLINE',
        paymentStatus: 'PAID',
      },
      {
        userId: createdUsers[4]._id, // Emma Johnson
        slotId: slots.find(s => s.lotId.equals(createdLots[1]._id) && s.slotNumber === 5)._id,
        lotId: createdLots[1]._id,
        startTime: new Date(Date.now() + 24 * 60 * 60 * 1000),
        endTime: new Date(Date.now() + 28 * 60 * 60 * 1000),
        status: 'CONFIRMED',
        bookingMode: 'ONLINE',
        paymentStatus: 'PAID',
      },
    ];

    await Booking.insertMany(bookings);
    console.log('Bookings seeded');

    // Seed feedbacks
    const feedbacks = [
      {
        userId: createdUsers[3]._id, // Mike Driver
        lotId: createdLots[0]._id,
        rating: 5,
        comment: 'Great location and well-maintained facilities!',
      },
      {
        userId: createdUsers[4]._id, // Emma Johnson
        lotId: createdLots[1]._id,
        rating: 4,
        comment: 'Good parking, slightly expensive but worth it.',
      },
    ];

    await Feedback.insertMany(feedbacks);
    console.log('Feedbacks seeded');

    // Seed notifications
    const notifications = [
      {
        recipientId: createdUsers[0]._id, // Admin
        type: 'LOT_REGISTRATION',
        message: 'New parking lot "Shopping Mall Parking" awaits approval',
        status: 'UNREAD',
      },
    ];

    await Notification.insertMany(notifications);
    console.log('Notifications seeded');

    console.log('Database seeding completed successfully!');
  } catch (error) {
    console.error('Error seeding database:', error);
  }
}
