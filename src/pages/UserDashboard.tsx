import { useState, useEffect } from 'react';
import { storage } from '../utils/storage';
import { ParkingLot, ParkingSlot, Booking, ParkingLotWithAvailability } from '../types';
import { MapPin, Clock, Car, Search, Filter, Star, Navigation, Loader } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { useNavigate } from 'react-router-dom';
import { MapComponent } from '../components/MapComponent';

export const UserDashboard = () => {
  const { user } = useAuth();
  const { socket } = useSocket();
  const navigate = useNavigate();
  const [lots, setLots] = useState<ParkingLotWithAvailability[]>([]);
  const [slots, setSlots] = useState<ParkingSlot[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [searchRadius, setSearchRadius] = useState(5);
  const [minSlots, setMinSlots] = useState(0);
  const [maxPrice, setMaxPrice] = useState(100);
  const [selectedLot, setSelectedLot] = useState<ParkingLot | null>(null);
  const [userLocation, setUserLocation] = useState({ lat: 40.7128, lng: -74.0060 });
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);

  useEffect(() => {
    loadData();
  }, [user, currentPage, userLocation, searchRadius, minSlots, maxPrice]);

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

      socket.on('slotUpdated', ({ slotId, status }) => {
        setSlots(prev => prev.map(slot =>
          slot.id === slotId ? { ...slot, status } : slot
        ));
      });

      socket.on('notification', (notification) => {
        // Handle real-time notifications
        console.log('New notification:', notification);
      });

      return () => {
        socket.off('bookingCreated');
        socket.off('bookingUpdated');
        socket.off('slotUpdated');
        socket.off('notification');
      };
    }
  }, [socket, user]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [lotsResponse, allSlots, bookingsResponse] = await Promise.all([
        storage.getLots({
          status: 'APPROVED',
          page: currentPage,
          limit: 10,
          lat: userLocation.lat,
          lng: userLocation.lng,
          radius: searchRadius * 1000 // Convert km to meters
        }),
        storage.getSlots(),
        storage.getBookings(1, 10),
      ]);

      const userBookings = bookingsResponse.data.filter((b: Booking) => b.userId === user?.id);
      setBookings(userBookings);

      if (currentPage === 1) {
        setLots(lotsResponse.data);
      } else {
        setLots(prev => [...prev, ...lotsResponse.data]);
      }
      setHasMore(lotsResponse.hasMore);
      setSlots(allSlots);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const calculateDistance = (lat1: number, lng1: number, lat2: number, lng2: number) => {
    const R = 6371;
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lng2 - lng1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  const filteredLots = lots
    .filter(
      (lot) =>
        (lot.availableSlots || 0) >= minSlots &&
        lot.pricePerHour <= maxPrice
    )
    .sort((a, b) => {
      const distA = calculateDistance(
        userLocation.lat,
        userLocation.lng,
        a.location.lat,
        a.location.lng
      );
      const distB = calculateDistance(
        userLocation.lat,
        userLocation.lng,
        b.location.lat,
        b.location.lng
      );
      return distA - distB;
    });

  const handleUseMyLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          setUserLocation({ lat: latitude, lng: longitude });
          setCurrentPage(1); // Reset to first page when location changes
          alert('Location updated to your current position!');
        },
        (error) => {
          console.error('Error getting location:', error);
          alert('Unable to get your location. Please check your browser permissions.');
        }
      );
    } else {
      alert('Geolocation is not supported by this browser.');
    }
  };

  const handleBookNow = (lot: ParkingLot) => {
    setSelectedLot(lot);
  };

  const confirmBooking = async () => {
    if (!selectedLot || !user) return;

    const lotSlots = slots.filter((s) => s.lotId === selectedLot.id && s.status === 'FREE');
    if (lotSlots.length === 0) {
      alert('No available slots');
      return;
    }

    const selectedSlot = lotSlots[0];
    const startTime = new Date();
    const endTime = new Date(startTime.getTime() + 2 * 60 * 60 * 1000);

    const bookingData = {
      slotId: selectedSlot.id,
      lotId: selectedLot.id,
      startTime: startTime.toISOString(),
      endTime: endTime.toISOString(),
      status: 'CONFIRMED' as const,
      bookingMode: 'ONLINE' as const,
      paymentStatus: 'PAID' as const,
    };

    const newBooking = await storage.createBooking(bookingData);
    if (newBooking) {
      setSelectedLot(null);
      loadData();
      alert('Booking confirmed!');
    } else {
      alert('Failed to create booking');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900 mb-2">Find Parking</h1>
          <p className="text-slate-600">Discover available parking spots near you</p>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-1 space-y-6">
            <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
              <div className="flex items-center gap-2 mb-4">
                <Filter className="w-5 h-5 text-blue-600" />
                <h2 className="text-lg font-semibold text-slate-900">Filters</h2>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Search Radius: {searchRadius} km
                  </label>
                  <input
                    type="range"
                    min="1"
                    max="20"
                    value={searchRadius}
                    onChange={(e) => setSearchRadius(Number(e.target.value))}
                    className="w-full accent-blue-600"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Min Available Slots: {minSlots}
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="50"
                    value={minSlots}
                    onChange={(e) => setMinSlots(Number(e.target.value))}
                    className="w-full accent-blue-600"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Max Price: ₹{maxPrice}/hr
                  </label>
                  <input
                    type="range"
                    min="1"
                    max="100"
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(Number(e.target.value))}
                    className="w-full accent-blue-600"
                  />
                </div>
              </div>

              <button
                onClick={handleUseMyLocation}
                className="mt-6 w-full flex items-center justify-center gap-2 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition font-medium"
              >
                <Navigation className="w-4 h-4" />
                Use My Location
              </button>

              <div className="mt-4">
                <label className="block text-sm font-medium text-slate-700 mb-2">Or select location on map</label>
                <MapComponent
                  onLocationSelect={(lat, lng) => {
                    setUserLocation({ lat, lng });
                    setCurrentPage(1); // Reset to first page when location changes
                  }}
                  initialLat={userLocation.lat}
                  initialLng={userLocation.lng}
                  showCurrentLocation={true}
                  height="250px"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Latitude</label>
                  <input
                    type="number"
                    step="any"
                    value={userLocation.lat}
                    onChange={(e) => {
                      setUserLocation({ ...userLocation, lat: parseFloat(e.target.value) || 0 });
                      setCurrentPage(1); // Reset to first page when location changes
                    }}
                    className="w-full px-4 py-3 rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                    placeholder="12.9629"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Longitude</label>
                  <input
                    type="number"
                    step="any"
                    value={userLocation.lng}
                    onChange={(e) => {
                      setUserLocation({ ...userLocation, lng: parseFloat(e.target.value) || 0 });
                      setCurrentPage(1); // Reset to first page when location changes
                    }}
                    className="w-full px-4 py-3 rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                    placeholder="77.57750"
                  />
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
              <h3 className="text-lg font-semibold text-slate-900 mb-4">My Bookings</h3>
              <div className="space-y-3">
                {bookings.length === 0 ? (
                  <p className="text-sm text-slate-500">No active bookings</p>
                ) : (
                  bookings.slice(0, 3).map((booking) => {
                    const lot = lots.find((l) => l.id === booking.lotId);
                    return (
                      <div
                        key={booking.id}
                        className="p-3 bg-blue-50 rounded-lg border border-blue-100"
                      >
                        <div className="font-medium text-sm text-slate-900">{lot?.name}</div>
                        <div className="text-xs text-slate-600 mt-1">
                          {new Date(booking.startTime).toLocaleString()}
                        </div>
                        <div className="mt-2">
                          <span className="text-xs px-2 py-1 bg-green-100 text-green-700 rounded-full font-medium">
                            {booking.status}
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
                {bookings.length > 0 && (
                  <button
                    onClick={() => navigate('/bookings')}
                    className="text-sm text-blue-600 hover:underline font-medium"
                  >
                    View all bookings →
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="lg:col-span-2">
            <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200 mb-6">
              <div className="flex items-center gap-2 mb-4">
                <Search className="w-5 h-5 text-blue-600" />
                <h2 className="text-lg font-semibold text-slate-900">
                  Available Parking Lots ({filteredLots.length})
                </h2>
              </div>

              <div className="space-y-4">
                {loading && currentPage === 1 ? (
                  <div className="flex justify-center py-8">
                    <Loader className="w-8 h-8 animate-spin text-blue-600" />
                  </div>
                ) : (
                  <>
                    {filteredLots.map((lot) => {
                      const lotSlots = slots.filter((s) => s.lotId === lot.id);
                      const freeSlots = lotSlots.filter((s) => s.status === 'FREE').length;
                      const distance = calculateDistance(
                        userLocation.lat,
                        userLocation.lng,
                        lot.location.lat,
                        lot.location.lng
                      );
                      // TODO: Load feedbacks asynchronously in a separate component or use useEffect
                      const avgRating = 0; // Placeholder for now

                      return (
                        <div
                          key={lot.id}
                          className="p-6 border border-slate-200 rounded-xl hover:shadow-md transition-all"
                        >
                          <div className="flex justify-between items-start mb-4">
                            <div>
                              <h3 className="text-lg font-semibold text-slate-900">{lot.name}</h3>
                              <div className="flex items-center gap-2 mt-1 text-sm text-slate-600">
                                <MapPin className="w-4 h-4" />
                                <span>{lot.address}</span>
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="text-2xl font-bold text-blue-600">
                                ₹{lot.pricePerHour}
                                <span className="text-sm text-slate-500">/hr</span>
                              </div>
                              {avgRating > 0 && (
                                <div className="flex items-center gap-1 mt-1 text-sm text-slate-600">
                                  <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                                  <span>{avgRating.toFixed(1)}</span>
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="grid grid-cols-3 gap-4 mb-4">
                            <div className="flex items-center gap-2 text-sm">
                              <Car className="w-4 h-4 text-slate-400" />
                              <span className="text-slate-600">
                                <span className="font-semibold text-green-600">{freeSlots}</span> / {lot.totalSlots} free
                              </span>
                            </div>
                            <div className="flex items-center gap-2 text-sm">
                              <Navigation className="w-4 h-4 text-slate-400" />
                              <span className="text-slate-600">{distance.toFixed(1)} km away</span>
                            </div>
                            <div className="flex items-center gap-2 text-sm">
                              <Clock className="w-4 h-4 text-slate-400" />
                              <span className="text-slate-600">{lot.timings}</span>
                            </div>
                          </div>

                          <div className="flex gap-3">
                            <button
                              onClick={() => handleBookNow(lot)}
                              disabled={freeSlots === 0}
                              className={`flex-1 py-2 rounded-lg font-medium transition ${
                                freeSlots > 0
                                  ? 'bg-blue-600 text-white hover:bg-blue-700'
                                  : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                              }`}
                            >
                              {freeSlots > 0 ? 'Book Now' : 'Fully Booked'}
                            </button>
                            <button className="px-4 py-2 border border-slate-300 rounded-lg text-slate-600 hover:bg-slate-50 transition font-medium">
                              View Details
                            </button>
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
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {selectedLot && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-8 max-w-md w-full">
            <h2 className="text-2xl font-bold text-slate-900 mb-4">Confirm Booking</h2>
            <div className="space-y-3 mb-6">
              <div className="flex justify-between text-sm">
                <span className="text-slate-600">Parking Lot:</span>
                <span className="font-semibold text-slate-900">{selectedLot.name}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-600">Duration:</span>
                <span className="font-semibold text-slate-900">2 hours</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-600">Price:</span>
                <span className="font-semibold text-blue-600">₹{selectedLot.pricePerHour * 2}</span>
              </div>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setSelectedLot(null)}
                className="flex-1 py-3 border border-slate-300 rounded-lg text-slate-600 hover:bg-slate-50 transition font-medium"
              >
                Cancel
              </button>
              <button
                onClick={confirmBooking}
                className="flex-1 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition font-medium"
              >
                Confirm & Pay
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
