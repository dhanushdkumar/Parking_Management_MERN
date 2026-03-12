import { User, ParkingLot, ParkingSlot, Booking, Feedback, Notification, ParkingLotWithAvailability } from '../types';

const API_BASE_URL = 'http://localhost:5000/api';

const getAuthHeaders = (): Record<string, string> => {
  const token = localStorage.getItem('token');
  return token ? { Authorization: `Bearer ${token}` } : {};
};

interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  hasMore: boolean;
}

export const storage = {
  // Users
  getUsers: async (): Promise<User[]> => {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/users`, { headers: getAuthHeaders() });
      if (response.ok) {
        const data = await response.json();
        return data;
      }
      return [];
    } catch (error) {
      console.error('Error fetching users:', error);
      return [];
    }
  },

  // Parking Lots
  getLots: async (filters?: { status?: string; ownerId?: string; lat?: number; lng?: number; radius?: number; page?: number; limit?: number }): Promise<PaginatedResponse<ParkingLotWithAvailability>> => {
    try {
      const queryParams = new URLSearchParams();
      if (filters?.status) queryParams.append('status', filters.status);
      if (filters?.ownerId) queryParams.append('ownerId', filters.ownerId);
      if (filters?.lat) queryParams.append('lat', filters.lat.toString());
      if (filters?.lng) queryParams.append('lng', filters.lng.toString());
      if (filters?.radius) queryParams.append('radius', filters.radius.toString());
      if (filters?.page) queryParams.append('page', filters.page.toString());
      if (filters?.limit) queryParams.append('limit', filters.limit.toString());

      const response = await fetch(`${API_BASE_URL}/lots?${queryParams}`, { headers: getAuthHeaders() });
      if (response.ok) {
        const data = await response.json();
        return {
          data: data.lots || data,
          total: data.total || data.length,
          page: data.page || 1,
          limit: data.limit || 10,
          hasMore: data.hasMore || false,
        };
      }
      return { data: [], total: 0, page: 1, limit: 10, hasMore: false };
    } catch (error) {
      console.error('Error fetching lots:', error);
      return { data: [], total: 0, page: 1, limit: 10, hasMore: false };
    }
  },

  createLot: async (lotData: Omit<ParkingLot, 'id' | 'createdAt' | 'updatedAt'>): Promise<ParkingLot | null> => {
    try {
      const response = await fetch(`${API_BASE_URL}/lots`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify(lotData),
      });
      if (response.ok) {
        const data = await response.json();
        return data;
      }
      return null;
    } catch (error) {
      console.error('Error creating lot:', error);
      return null;
    }
  },

  updateLot: async (id: string, updates: Partial<ParkingLot>): Promise<ParkingLot | null> => {
    try {
      const response = await fetch(`${API_BASE_URL}/lots/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify(updates),
      });
      if (response.ok) {
        const data = await response.json();
        return data;
      }
      return null;
    } catch (error) {
      console.error('Error updating lot:', error);
      return null;
    }
  },

  // Parking Slots
  getSlots: async (lotId?: string): Promise<ParkingSlot[]> => {
    try {
      const url = lotId ? `${API_BASE_URL}/slots/lot/${lotId}` : `${API_BASE_URL}/slots`;
      const response = await fetch(url, { headers: getAuthHeaders() });
      if (response.ok) {
        const data = await response.json();
        return data;
      }
      return [];
    } catch (error) {
      console.error('Error fetching slots:', error);
      return [];
    }
  },

  updateSlot: async (id: string, updates: Partial<ParkingSlot>): Promise<ParkingSlot | null> => {
    try {
      const response = await fetch(`${API_BASE_URL}/slots/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify(updates),
      });
      if (response.ok) {
        const data = await response.json();
        return data;
      }
      return null;
    } catch (error) {
      console.error('Error updating slot:', error);
      return null;
    }
  },

  createSlot: async (slotData: Omit<ParkingSlot, 'id' | 'createdAt'>): Promise<ParkingSlot | null> => {
    try {
      const response = await fetch(`${API_BASE_URL}/slots`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify(slotData),
      });
      if (response.ok) {
        const data = await response.json();
        return data;
      }
      return null;
    } catch (error) {
      console.error('Error creating slot:', error);
      return null;
    }
  },

  // Bookings
  getBookings: async (page?: number, limit?: number): Promise<PaginatedResponse<Booking>> => {
    try {
      const queryParams = new URLSearchParams();
      if (page) queryParams.append('page', page.toString());
      if (limit) queryParams.append('limit', limit.toString());

      const response = await fetch(`${API_BASE_URL}/bookings?${queryParams}`, { headers: getAuthHeaders() });
      if (response.ok) {
        const data = await response.json();
        return {
          data: data.bookings || data,
          total: data.total || data.length,
          page: data.page || 1,
          limit: data.limit || 10,
          hasMore: data.hasMore || false,
        };
      }
      return { data: [], total: 0, page: 1, limit: 10, hasMore: false };
    } catch (error) {
      console.error('Error fetching bookings:', error);
      return { data: [], total: 0, page: 1, limit: 10, hasMore: false };
    }
  },

  createBooking: async (bookingData: Omit<Booking, 'id' | 'createdAt' | 'updatedAt'>): Promise<Booking | null> => {
    try {
      const response = await fetch(`${API_BASE_URL}/bookings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify(bookingData),
      });
      if (response.ok) {
        const data = await response.json();
        return data;
      }
      return null;
    } catch (error) {
      console.error('Error creating booking:', error);
      return null;
    }
  },

  updateBooking: async (id: string, updates: Partial<Booking>): Promise<Booking | null> => {
    try {
      const response = await fetch(`${API_BASE_URL}/bookings/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify(updates),
      });
      if (response.ok) {
        const data = await response.json();
        return data;
      }
      return null;
    } catch (error) {
      console.error('Error updating booking:', error);
      return null;
    }
  },

  // Feedbacks
  getFeedbacks: async (lotId?: string): Promise<Feedback[]> => {
    try {
      const url = lotId ? `${API_BASE_URL}/feedbacks?lotId=${lotId}` : `${API_BASE_URL}/feedbacks`;
      const response = await fetch(url, { headers: getAuthHeaders() });
      if (response.ok) {
        const data = await response.json();
        return data;
      }
      return [];
    } catch (error) {
      console.error('Error fetching feedbacks:', error);
      return [];
    }
  },

  createFeedback: async (feedbackData: Omit<Feedback, 'id' | 'createdAt'>): Promise<Feedback | null> => {
    try {
      const response = await fetch(`${API_BASE_URL}/feedbacks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify(feedbackData),
      });
      if (response.ok) {
        const data = await response.json();
        return data;
      }
      return null;
    } catch (error) {
      console.error('Error creating feedback:', error);
      return null;
    }
  },

  // Notifications
  getNotifications: async (): Promise<Notification[]> => {
    try {
      const response = await fetch(`${API_BASE_URL}/notifications`, { headers: getAuthHeaders() });
      if (response.ok) {
        const data = await response.json();
        return data;
      }
      return [];
    } catch (error) {
      console.error('Error fetching notifications:', error);
      return [];
    }
  },

  createNotification: async (notificationData: Omit<Notification, 'id' | 'status' | 'createdAt'>): Promise<boolean> => {
    try {
      const response = await fetch(`${API_BASE_URL}/notifications`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify(notificationData),
      });
      return response.ok;
    } catch (error) {
      console.error('Error creating notification:', error);
      return false;
    }
  },

  markNotificationRead: async (id: string): Promise<boolean> => {
    try {
      const response = await fetch(`${API_BASE_URL}/notifications/${id}/read`, {
        method: 'PUT',
        headers: getAuthHeaders(),
      });
      return response.ok;
    } catch (error) {
      console.error('Error marking notification read:', error);
      return false;
    }
  },

  clear: () => {
    localStorage.clear();
  },
};
