export type Role = "USER" | "OWNER" | "ADMIN";

export type LotStatus = "PENDING" | "APPROVED" | "REJECTED";

export type SlotStatus = "FREE" | "OCCUPIED" | "MAINTENANCE";

export type SlotType = "REGULAR" | "COMPACT" | "LARGE" | "DISABLED";

export type BookingStatus = "CONFIRMED" | "CANCELLED" | "COMPLETED";

export type BookingMode = "ONLINE" | "OFFLINE";

export type PaymentStatus = "PENDING" | "PAID" | "NOT_REQUIRED";

export type NotificationStatus = "READ" | "UNREAD";

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  phone: string;
  password: string;
  createdAt: string;
}

export interface ParkingLot {
  id: string;
  ownerId: string;
  name: string;
  address: string;
  location: {
    lat: number;
    lng: number;
  };
  totalSlots: number;
  pricePerHour: number;
  timings: string;
  status: LotStatus;
  rejectionReason?: string;
  images?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface ParkingLotWithAvailability extends ParkingLot {
  availableSlots: number;
  distance?: number;
}

export interface ParkingSlot {
  id: string;
  lotId: string;
  slotNumber: number;
  slotType: SlotType;
  status: SlotStatus;
  createdAt: string;
}

export interface Booking {
  id: string;
  userId?: string;
  ownerId?: string;
  slotId: string;
  lotId: string;
  startTime: string;
  endTime: string;
  status: BookingStatus;
  bookingMode: BookingMode;
  paymentStatus: PaymentStatus;
  customerName?: string;
  customerContact?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Feedback {
  id: string;
  userId: string;
  lotId: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface Notification {
  id: string;
  recipientId: string;
  type: string;
  message: string;
  status: NotificationStatus;
  createdAt: string;
}
