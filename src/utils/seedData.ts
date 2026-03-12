import { User, ParkingLot, ParkingSlot, Booking, Feedback, Notification } from '../types';
import { storage } from './storage';

export const seedInitialData = async () => {
  const existingUsers = await storage.getUsers();
  if (existingUsers.length > 0) return;

  const users: User[] = [
    {
      id: 'admin-1',
      name: 'Admin User',
      email: 'admin@parking.com',
      password: 'admin123',
      role: 'ADMIN',
      phone: '+1234567890',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'owner-1',
      name: 'John Owner',
      email: 'owner@parking.com',
      password: 'owner123',
      role: 'OWNER',
      phone: '+1234567891',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'owner-2',
      name: 'Sarah Manager',
      email: 'sarah@parking.com',
      password: 'owner123',
      role: 'OWNER',
      phone: '+1234567892',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'user-1',
      name: 'Mike Driver',
      email: 'user@parking.com',
      password: 'user123',
      role: 'USER',
      phone: '+1234567893',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'user-2',
      name: 'Emma Johnson',
      email: 'emma@parking.com',
      password: 'user123',
      role: 'USER',
      phone: '+1234567894',
      createdAt: new Date().toISOString(),
    },
  ];

  const lots: ParkingLot[] = [
    {
      id: 'lot-1',
      ownerId: 'owner-1',
      name: 'Downtown Parking Plaza',
      address: '123 Main Street, Downtown',
      location: { lat: 40.7128, lng: -74.0060 },
      totalSlots: 50,
      pricePerHour: 5,
      timings: '24/7',
      status: 'APPROVED',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'lot-2',
      ownerId: 'owner-1',
      name: 'City Center Garage',
      address: '456 Oak Avenue, City Center',
      location: { lat: 40.7580, lng: -73.9855 },
      totalSlots: 100,
      pricePerHour: 8,
      timings: '6:00 AM - 10:00 PM',
      status: 'APPROVED',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'lot-3',
      ownerId: 'owner-2',
      name: 'Airport Parking Hub',
      address: '789 Airport Road',
      location: { lat: 40.6413, lng: -73.7781 },
      totalSlots: 200,
      pricePerHour: 3,
      timings: '24/7',
      status: 'APPROVED',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'lot-4',
      ownerId: 'owner-2',
      name: 'Shopping Mall Parking',
      address: '321 Mall Boulevard',
      location: { lat: 40.7489, lng: -73.9680 },
      totalSlots: 75,
      pricePerHour: 4,
      timings: '8:00 AM - 11:00 PM',
      status: 'PENDING',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];

  const slots: ParkingSlot[] = [];
  lots.forEach((lot) => {
    for (let i = 1; i <= lot.totalSlots; i++) {
      const slotType =
        i <= 5 ? 'DISABLED' :
        i <= 15 ? 'COMPACT' :
        i <= 25 ? 'LARGE' :
        'REGULAR';

      const status = Math.random() > 0.7 ? 'OCCUPIED' : 'FREE';

      slots.push({
        id: `slot-${lot.id}-${i}`,
        lotId: lot.id,
        slotNumber: i,
        slotType,
        status,
        createdAt: new Date().toISOString(),
      });
    }
  });

  const bookings: Booking[] = [
    {
      id: 'booking-1',
      userId: 'user-1',
      slotId: 'slot-lot-1-1',
      lotId: 'lot-1',
      startTime: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
      endTime: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(),
      status: 'CONFIRMED',
      bookingMode: 'ONLINE',
      paymentStatus: 'PAID',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'booking-2',
      userId: 'user-2',
      slotId: 'slot-lot-2-5',
      lotId: 'lot-2',
      startTime: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      endTime: new Date(Date.now() + 28 * 60 * 60 * 1000).toISOString(),
      status: 'CONFIRMED',
      bookingMode: 'ONLINE',
      paymentStatus: 'PAID',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];

  const feedbacks: Feedback[] = [
    {
      id: 'feedback-1',
      userId: 'user-1',
      lotId: 'lot-1',
      rating: 5,
      comment: 'Great location and well-maintained facilities!',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'feedback-2',
      userId: 'user-2',
      lotId: 'lot-2',
      rating: 4,
      comment: 'Good parking, slightly expensive but worth it.',
      createdAt: new Date().toISOString(),
    },
  ];

  const notifications: Notification[] = [
    {
      id: 'notif-1',
      recipientId: 'admin-1',
      type: 'LOT_REGISTRATION',
      message: 'New parking lot "Shopping Mall Parking" awaits approval',
      status: 'UNREAD',
      createdAt: new Date().toISOString(),
    },
  ];

  // Note: In a real implementation, these would be API calls to create the data
  // For now, this is just seeding the local storage or database
  console.log('Seeding data:', { users, lots, slots, bookings, feedbacks, notifications });
};
