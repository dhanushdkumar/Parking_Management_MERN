import { useState, useEffect } from 'react';
import { storage } from '../utils/storage';
import { Booking, ParkingLot, ParkingSlot } from '../types';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { Calendar, Clock, MapPin, DollarSign, XCircle, Edit, Loader } from 'lucide-react';

export const BookingsPage = () => {
  const { user } = useAuth();
  const { socket } = useSocket();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [lots, setLots] = useState<ParkingLot[]>([]);
  const [slots, setSlots] = useState<ParkingSlot[]>([]);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);

  useEffect(() => {
    loadData();
  }, [user, currentPage]);

  // Helper function to transform booking object from socket events
  const transformBookingFromSocket = (booking: Record<string, unknown>) => {
    const bookingObj = booking.toObject ? booking.toObject() : booking;
    return {
      ...bookingObj,
      id: bookingObj._id?.toString() || bookingObj.id,
      _id: undefined,
      userId: bookingObj.userId?.toString() || bookingObj.userId,
      ownerId: bookingObj.ownerId?.toString() || bookingObj.ownerId,
      slotId: bookingObj.slotId?.toString() || bookingObj.slotId,
      lotId: bookingObj.lotId?.toString() || bookingObj.lotId
    };
  };

  useEffect(() => {
    if (socket) {
      socket.on('bookingCreated', (booking) => {
        if (booking.userId === user?.id || booking.userId?.toString() === user?.id) {
          const transformedBooking = transformBookingFromSocket(booking);
          setBookings(prev => [transformedBooking, ...prev]);
        }
      });

      socket.on('bookingUpdated', (booking) => {
        if (booking.userId === user?.id || booking.userId?.toString() === user?.id) {
          const transformedBooking = transformBookingFromSocket(booking);
          setBookings(prev => prev.map(b => b.id === transformedBooking.id ? transformedBooking : b));
        }
      });

      return () => {
        socket.off('bookingCreated');
        socket.off('bookingUpdated');
      };
    }
  }, [socket, user]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [bookingsResponse, lotsResponse, allSlots] = await Promise.all([
        storage.getBookings(currentPage, 10),
        storage.getLots({ status: 'APPROVED' }),
        storage.getSlots(),
      ]);

      const userBookings = bookingsResponse.data.filter((b: Booking) => b.userId === user?.id);
      if (currentPage === 1) {
        setBookings(userBookings);
      } else {
        setBookings(prev => [...prev, ...userBookings]);
      }
      setHasMore(bookingsResponse.hasMore);
      setLots(lotsResponse.data);
      setSlots(allSlots);
    } catch (error) {
      console.error('Error loading bookings data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCancelBooking = async () => {
    if (!selectedBooking) return;

    const success = await storage.updateBooking(selectedBooking.id, { status: 'CANCELLED' });
    if (success) {
      setShowCancelModal(false);
      setSelectedBooking(null);
      loadData();
      alert('Booking cancelled successfully');
    } else {
      alert('Failed to cancel booking');
    }
  };

  const getBookingDetails = (booking: Booking) => {
    const lot = lots.find((l) => l.id === booking.lotId);
    const slot = slots.find((s) => s.id === booking.slotId);
    const duration =
      (new Date(booking.endTime).getTime() - new Date(booking.startTime).getTime()) / 3600000;
    const cost = (lot?.pricePerHour || 0) * duration;

    return { lot, slot, duration, cost };
  };

  const activeBookings = bookings.filter((b) => b.status === 'CONFIRMED');
  const pastBookings = bookings.filter((b) => b.status === 'COMPLETED' || b.status === 'CANCELLED');

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900 mb-2">My Bookings</h1>
          <p className="text-slate-600">Manage your parking reservations</p>
        </div>

        <div className="mb-8">
          <h2 className="text-xl font-semibold text-slate-900 mb-4">
            Active Bookings ({activeBookings.length})
          </h2>
          {loading && currentPage === 1 ? (
            <div className="flex justify-center py-8">
              <Loader className="w-8 h-8 animate-spin text-blue-600" />
            </div>
          ) : activeBookings.length === 0 ? (
            <div className="bg-white rounded-xl p-12 text-center shadow-sm border border-slate-200">
              <Calendar className="w-16 h-16 text-slate-300 mx-auto mb-4" />
              <p className="text-slate-500">No active bookings</p>
            </div>
          ) : (
            <div className="space-y-4">
              {activeBookings.map((booking) => {
                const { lot, slot, duration, cost } = getBookingDetails(booking);
                return (
                  <div
                    key={booking.id}
                    className="bg-white rounded-xl p-6 shadow-sm border-2 border-blue-200"
                  >
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h3 className="text-xl font-semibold text-slate-900">{lot?.name}</h3>
                        <div className="flex items-center gap-2 mt-1 text-sm text-slate-600">
                          <MapPin className="w-4 h-4" />
                          <span>{lot?.address}</span>
                        </div>
                      </div>
                      <span className="px-4 py-2 bg-green-100 text-green-700 rounded-full font-medium text-sm">
                        {booking.status}
                      </span>
                    </div>

                    <div className="grid md:grid-cols-2 gap-4 mb-6 pb-6 border-b border-slate-200">
                      <div className="space-y-3">
                        <div className="flex items-start gap-3">
                          <Calendar className="w-5 h-5 text-blue-600 mt-0.5" />
                          <div>
                            <div className="text-sm text-slate-600">Check-in</div>
                            <div className="font-semibold text-slate-900">
                              {new Date(booking.startTime).toLocaleString()}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-start gap-3">
                          <Clock className="w-5 h-5 text-blue-600 mt-0.5" />
                          <div>
                            <div className="text-sm text-slate-600">Duration</div>
                            <div className="font-semibold text-slate-900">{duration.toFixed(1)} hours</div>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-3">
                        <div className="flex items-start gap-3">
                          <Calendar className="w-5 h-5 text-blue-600 mt-0.5" />
                          <div>
                            <div className="text-sm text-slate-600">Check-out</div>
                            <div className="font-semibold text-slate-900">
                              {new Date(booking.endTime).toLocaleString()}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-start gap-3">
                          <DollarSign className="w-5 h-5 text-blue-600 mt-0.5" />
                          <div>
                            <div className="text-sm text-slate-600">Total Cost</div>
                            <div className="font-semibold text-blue-600 text-lg">${cost.toFixed(2)}</div>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="text-sm text-slate-600">
                        <span className="font-medium">Slot:</span> {slot?.slotNumber} ({slot?.slotType})
                      </div>
                      <div className="flex gap-3">
                        <button className="flex items-center gap-2 px-4 py-2 border border-slate-300 text-slate-600 rounded-lg hover:bg-slate-50 transition font-medium text-sm">
                          <Edit className="w-4 h-4" />
                          Reschedule
                        </button>
                        <button
                          onClick={() => {
                            setSelectedBooking(booking);
                            setShowCancelModal(true);
                          }}
                          className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition font-medium text-sm"
                        >
                          <XCircle className="w-4 h-4" />
                          Cancel
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
              {hasMore && (
                <div className="text-center py-4">
                  <button
                    onClick={() => setCurrentPage(prev => prev + 1)}
                    className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition font-medium"
                  >
                    Load More
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        <div>
          <h2 className="text-xl font-semibold text-slate-900 mb-4">
            Past Bookings ({pastBookings.length})
          </h2>
          {pastBookings.length === 0 ? (
            <div className="bg-white rounded-xl p-12 text-center shadow-sm border border-slate-200">
              <Clock className="w-16 h-16 text-slate-300 mx-auto mb-4" />
              <p className="text-slate-500">No past bookings</p>
            </div>
          ) : (
            <div className="space-y-4">
              {pastBookings.map((booking) => {
                const { lot, slot, duration, cost } = getBookingDetails(booking);
                return (
                  <div
                    key={booking.id}
                    className="bg-white rounded-xl p-6 shadow-sm border border-slate-200 opacity-75"
                  >
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h3 className="text-lg font-semibold text-slate-900">{lot?.name}</h3>
                        <div className="flex items-center gap-2 mt-1 text-sm text-slate-600">
                          <MapPin className="w-4 h-4" />
                          <span>{lot?.address}</span>
                        </div>
                      </div>
                      <span
                        className={`px-3 py-1 rounded-full font-medium text-sm ${
                          booking.status === 'COMPLETED'
                            ? 'bg-slate-100 text-slate-700'
                            : 'bg-red-100 text-red-700'
                        }`}
                      >
                        {booking.status}
                      </span>
                    </div>

                    <div className="grid md:grid-cols-4 gap-4 text-sm">
                      <div>
                        <span className="text-slate-600">Date: </span>
                        <span className="font-medium text-slate-900">
                          {new Date(booking.startTime).toLocaleDateString()}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-600">Duration: </span>
                        <span className="font-medium text-slate-900">{duration.toFixed(1)}h</span>
                      </div>
                      <div>
                        <span className="text-slate-600">Slot: </span>
                        <span className="font-medium text-slate-900">{slot?.slotNumber}</span>
                      </div>
                      <div>
                        <span className="text-slate-600">Cost: </span>
                        <span className="font-medium text-slate-900">${cost.toFixed(2)}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {showCancelModal && selectedBooking && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-8 max-w-md w-full">
            <div className="text-center mb-6">
              <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <XCircle className="w-8 h-8 text-red-600" />
              </div>
              <h2 className="text-2xl font-bold text-slate-900 mb-2">Cancel Booking?</h2>
              <p className="text-slate-600">
                Are you sure you want to cancel this booking? This action cannot be undone.
              </p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => {
                  setShowCancelModal(false);
                  setSelectedBooking(null);
                }}
                className="flex-1 py-3 border border-slate-300 rounded-lg text-slate-600 hover:bg-slate-50 transition font-medium"
              >
                Keep Booking
              </button>
              <button
                onClick={handleCancelBooking}
                className="flex-1 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition font-medium"
              >
                Yes, Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
