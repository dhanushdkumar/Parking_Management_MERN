import { useState, useEffect } from 'react';
import { storage } from '../utils/storage';
import { ParkingLot, ParkingSlot, Booking } from '../types';
import { Building2, Plus, DollarSign, TrendingUp, Calendar } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { MapComponent } from '../components/MapComponent';

export const OwnerDashboard = () => {
  const { user } = useAuth();
  const { socket } = useSocket();
  const [lots, setLots] = useState<ParkingLot[]>([]);
  const [slots, setSlots] = useState<ParkingSlot[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [showAddLot, setShowAddLot] = useState(false);
  const [showAddSlots, setShowAddSlots] = useState(false);
  const [showOfflineBooking, setShowOfflineBooking] = useState(false);
  const [selectedLot, setSelectedLot] = useState<ParkingLot | null>(null);

  const [newLot, setNewLot] = useState({
    name: '',
    address: '',
    lat: 40.7128,
    lng: -74.0060,
    totalSlots: 20,
    pricePerHour: 5,
    timings: '24/7',
  });

  const [offlineBookingData, setOfflineBookingData] = useState({
    customerName: '',
    customerContact: '',
    slotId: '',
    hours: 2,
  });

  useEffect(() => {
    loadData();
  }, [user]);

  useEffect(() => {
    if (socket) {
      socket.on('lotStatusUpdate', (data) => {
        console.log('Lot status update received:', data);
        console.log('Current user ID:', user?.id);
        // Only reload if this update is for the current user
        if (data.ownerId === user?.id || !data.ownerId) {
          console.log('Reloading data for user:', user?.id);
          loadData(); // Reload data when lot status changes
        }
      });

      return () => {
        socket.off('lotStatusUpdate');
      };
    }
  }, [socket, user]);

  const loadData = async () => {
    try {
      const [lotsResponse, slotsResponse, bookingsResponse] = await Promise.all([
        storage.getLots(),
        storage.getSlots(),
        storage.getBookings(),
      ]);

      const ownerLots = lotsResponse.data.filter((l: ParkingLot) => l.ownerId === user?.id);
      setLots(ownerLots);
      setSlots(slotsResponse);
      setBookings(bookingsResponse.data);
    } catch (error) {
      console.error('Error loading owner data:', error);
    }
  };

  const handleAddLot = async () => {
    if (!user) return;

    const success = await storage.createLot({
      name: newLot.name,
      address: newLot.address,
      location: { lat: newLot.lat, lng: newLot.lng },
      totalSlots: newLot.totalSlots,
      pricePerHour: newLot.pricePerHour,
      timings: newLot.timings,
      ownerId: user.id,
      status: 'PENDING',
    });

    if (success) {
      setShowAddLot(false);
      setNewLot({
        name: '',
        address: '',
        lat: 40.7128,
        lng: -74.0060,
        totalSlots: 20,
        pricePerHour: 5,
        timings: '24/7',
      });
      loadData();
      alert('Parking lot submitted for approval!');
    } else {
      alert('Failed to create parking lot');
    }
  };

  const handleAddSlots = async () => {
    if (!selectedLot) return;

    const newSlots: Omit<ParkingSlot, 'id' | 'createdAt'>[] = [];
    for (let i = 1; i <= selectedLot.totalSlots; i++) {
      const existingSlot = slots.find(
        (s) => s.lotId === selectedLot.id && s.slotNumber === i
      );
      if (!existingSlot) {
        newSlots.push({
          lotId: selectedLot.id,
          slotNumber: i,
          slotType: i <= 5 ? 'DISABLED' : 'REGULAR',
          status: 'FREE',
        });
      }
    }

    if (newSlots.length > 0) {
      // Create slots via API
      const promises = newSlots.map(slot => storage.createSlot(slot));
      await Promise.all(promises);
      loadData();
      alert(`${newSlots.length} slots added!`);
    }

    setShowAddSlots(false);
    setSelectedLot(null);
  };

  const handleOfflineBooking = async () => {
    if (!selectedLot || !user) return;

    const slot = slots.find((s) => s.id === offlineBookingData.slotId);
    if (!slot) {
      alert('Invalid slot selected');
      return;
    }

    if (slot.status !== 'FREE') {
      alert('Slot is not available');
      return;
    }

    const startTime = new Date();
    const endTime = new Date(startTime.getTime() + offlineBookingData.hours * 60 * 60 * 1000);

    const bookingData = {
      ownerId: user.id,
      slotId: slot.id,
      lotId: selectedLot.id,
      startTime: startTime.toISOString(),
      endTime: endTime.toISOString(),
      status: 'CONFIRMED' as const,
      bookingMode: 'OFFLINE' as const,
      paymentStatus: 'NOT_REQUIRED' as const,
      customerName: offlineBookingData.customerName,
      customerContact: offlineBookingData.customerContact,
    };

    const booking = await storage.createBooking(bookingData);
    if (booking) {
      // Update slot status
      await storage.updateSlot(slot.id, { status: 'OCCUPIED' });

      setShowOfflineBooking(false);
      setOfflineBookingData({
        customerName: '',
        customerContact: '',
        slotId: '',
        hours: 2,
      });
      loadData();
      alert('Offline booking created!');
    } else {
      alert('Failed to create booking');
    }
  };

  const totalRevenue = bookings
    .filter((b) => lots.some((l) => l.id === b.lotId))
    .reduce((acc, b) => {
      const lot = lots.find((l) => l.id === b.lotId);
      const hours = (new Date(b.endTime).getTime() - new Date(b.startTime).getTime()) / 3600000;
      return acc + (lot?.pricePerHour || 0) * hours;
    }, 0);

  const totalBookings = bookings.filter((b) => lots.some((l) => l.id === b.lotId)).length;

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 mb-2">Owner Dashboard</h1>
            <p className="text-slate-600">Manage your parking lots and bookings</p>
          </div>
          <button
            onClick={() => setShowAddLot(true)}
            className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition font-medium shadow-lg shadow-blue-600/30"
          >
            <Plus className="w-5 h-5" />
            Add Parking Lot
          </button>
        </div>

        <div className="grid md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600 mb-1">Total Lots</p>
                <p className="text-3xl font-bold text-slate-900">{lots.length}</p>
              </div>
              <Building2 className="w-12 h-12 text-blue-600 opacity-20" />
            </div>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600 mb-1">Total Revenue</p>
                <p className="text-3xl font-bold text-green-600">${totalRevenue.toFixed(0)}</p>
              </div>
              <DollarSign className="w-12 h-12 text-green-600 opacity-20" />
            </div>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600 mb-1">Total Bookings</p>
                <p className="text-3xl font-bold text-slate-900">{totalBookings}</p>
              </div>
              <Calendar className="w-12 h-12 text-blue-600 opacity-20" />
            </div>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600 mb-1">Avg Occupancy</p>
                <p className="text-3xl font-bold text-slate-900">
                  {lots.length > 0
                    ? Math.round(
                        (slots.filter((s) => s.status === 'OCCUPIED').length / slots.length) * 100
                      )
                    : 0}
                  %
                </p>
              </div>
              <TrendingUp className="w-12 h-12 text-blue-600 opacity-20" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 mb-8">
          <div className="p-6 border-b border-slate-200">
            <h2 className="text-xl font-semibold text-slate-900">My Parking Lots</h2>
          </div>
          <div className="p-6">
            <div className="space-y-4">
              {lots.map((lot) => {
                const lotSlots = slots.filter((s) => s.lotId === lot.id);
                const freeSlots = lotSlots.filter((s) => s.status === 'FREE').length;
                const lotBookings = bookings.filter((b) => b.lotId === lot.id);

                return (
                  <div
                    key={lot.id}
                    className="p-6 border border-slate-200 rounded-xl hover:shadow-md transition"
                  >
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h3 className="text-lg font-semibold text-slate-900">{lot.name}</h3>
                        <p className="text-sm text-slate-600 mt-1">{lot.address}</p>
                        <div className="mt-2">
                          <span
                            className={`text-xs px-3 py-1 rounded-full font-medium ${
                              lot.status === 'APPROVED'
                                ? 'bg-green-100 text-green-700'
                                : lot.status === 'PENDING'
                                ? 'bg-yellow-100 text-yellow-700'
                                : 'bg-red-100 text-red-700'
                            }`}
                          >
                            {lot.status}
                          </span>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-2xl font-bold text-blue-600">${lot.pricePerHour}/hr</div>
                        <div className="text-sm text-slate-600 mt-1">{lot.timings}</div>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-4 mb-4">
                      <div className="text-sm">
                        <span className="text-slate-600">Total Slots: </span>
                        <span className="font-semibold text-slate-900">{lot.totalSlots}</span>
                      </div>
                      <div className="text-sm">
                        <span className="text-slate-600">Available: </span>
                        <span className="font-semibold text-green-600">{freeSlots}</span>
                      </div>
                      <div className="text-sm">
                        <span className="text-slate-600">Bookings: </span>
                        <span className="font-semibold text-slate-900">{lotBookings.length}</span>
                      </div>
                    </div>

                    {lot.status === 'REJECTED' && lot.rejectionReason && (
                      <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
                        <strong>Rejection Reason:</strong> {lot.rejectionReason}
                      </div>
                    )}

                    <div className="flex gap-3">
                      {lotSlots.length < lot.totalSlots && lot.status === 'APPROVED' && (
                        <button
                          onClick={() => {
                            setSelectedLot(lot);
                            setShowAddSlots(true);
                          }}
                          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition font-medium text-sm"
                        >
                          Add Slots
                        </button>
                      )}
                      {freeSlots > 0 && lot.status === 'APPROVED' && (
                        <button
                          onClick={() => {
                            setSelectedLot(lot);
                            setShowOfflineBooking(true);
                          }}
                          className="px-4 py-2 border border-blue-600 text-blue-600 rounded-lg hover:bg-blue-50 transition font-medium text-sm"
                        >
                          Walk-in Booking
                        </button>
                      )}
                      <button className="px-4 py-2 border border-slate-300 text-slate-600 rounded-lg hover:bg-slate-50 transition font-medium text-sm">
                        View Details
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {showAddLot && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl p-8 max-w-2xl w-full my-8">
            <h2 className="text-2xl font-bold text-slate-900 mb-6">Register New Parking Lot</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Lot Name</label>
                <input
                  type="text"
                  value={newLot.name}
                  onChange={(e) => setNewLot({ ...newLot, name: e.target.value })}
                  className="w-full px-4 py-3 rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                  placeholder="Downtown Parking"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Address</label>
                <input
                  type="text"
                  value={newLot.address}
                  onChange={(e) => setNewLot({ ...newLot, address: e.target.value })}
                  className="w-full px-4 py-3 rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                  placeholder="123 Main Street"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Select Location on Map</label>
                <MapComponent
                  onLocationSelect={(lat, lng) => {
                    console.log('Location selected:', lat, lng);
                    setNewLot({ ...newLot, lat, lng });
                  }}
                  initialLat={newLot.lat}
                  initialLng={newLot.lng}
                  showCurrentLocation={true}
                  height="300px"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Latitude</label>
                  <input
                    type="number"
                    step="any"
                    value={newLot.lat}
                    onChange={(e) => setNewLot({ ...newLot, lat: parseFloat(e.target.value) || 0 })}
                    className="w-full px-4 py-3 rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                    placeholder="12.9629"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Longitude</label>
                  <input
                    type="number"
                    step="any"
                    value={newLot.lng}
                    onChange={(e) => setNewLot({ ...newLot, lng: parseFloat(e.target.value) || 0 })}
                    className="w-full px-4 py-3 rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                    placeholder="77.57750"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Total Slots</label>
                  <input
                    type="number"
                    value={newLot.totalSlots}
                    onChange={(e) => setNewLot({ ...newLot, totalSlots: Number(e.target.value) })}
                    className="w-full px-4 py-3 rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Price/Hour ($)</label>
                  <input
                    type="number"
                    value={newLot.pricePerHour}
                    onChange={(e) => setNewLot({ ...newLot, pricePerHour: Number(e.target.value) })}
                    className="w-full px-4 py-3 rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Operating Hours</label>
                <input
                  type="text"
                  value={newLot.timings}
                  onChange={(e) => setNewLot({ ...newLot, timings: e.target.value })}
                  className="w-full px-4 py-3 rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                  placeholder="24/7 or 8:00 AM - 10:00 PM"
                />
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowAddLot(false)}
                className="flex-1 py-3 border border-slate-300 rounded-lg text-slate-600 hover:bg-slate-50 transition font-medium"
              >
                Cancel
              </button>
              <button
                onClick={handleAddLot}
                className="flex-1 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition font-medium"
              >
                Submit for Approval
              </button>
            </div>
          </div>
        </div>
      )}

      {showAddSlots && selectedLot && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-8 max-w-md w-full">
            <h2 className="text-2xl font-bold text-slate-900 mb-4">Add Slots</h2>
            <p className="text-slate-600 mb-6">
              Generate {selectedLot.totalSlots} parking slots for <strong>{selectedLot.name}</strong>?
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => {
                  setShowAddSlots(false);
                  setSelectedLot(null);
                }}
                className="flex-1 py-3 border border-slate-300 rounded-lg text-slate-600 hover:bg-slate-50 transition font-medium"
              >
                Cancel
              </button>
              <button
                onClick={handleAddSlots}
                className="flex-1 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition font-medium"
              >
                Generate Slots
              </button>
            </div>
          </div>
        </div>
      )}

      {showOfflineBooking && selectedLot && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl p-8 max-w-md w-full my-8">
            <h2 className="text-2xl font-bold text-slate-900 mb-6">Walk-in Booking</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Customer Name</label>
                <input
                  type="text"
                  value={offlineBookingData.customerName}
                  onChange={(e) =>
                    setOfflineBookingData({ ...offlineBookingData, customerName: e.target.value })
                  }
                  className="w-full px-4 py-3 rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                  placeholder="John Doe"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Contact Number</label>
                <input
                  type="tel"
                  value={offlineBookingData.customerContact}
                  onChange={(e) =>
                    setOfflineBookingData({ ...offlineBookingData, customerContact: e.target.value })
                  }
                  className="w-full px-4 py-3 rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                  placeholder="+1234567890"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Select Slot</label>
                <select
                  value={offlineBookingData.slotId}
                  onChange={(e) =>
                    setOfflineBookingData({ ...offlineBookingData, slotId: e.target.value })
                  }
                  className="w-full px-4 py-3 rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                >
                  <option value="">Choose a slot</option>
                  {slots
                    .filter((s) => s.lotId === selectedLot.id && s.status === 'FREE')
                    .map((slot) => (
                      <option key={slot.id} value={slot.id}>
                        Slot {slot.slotNumber} - {slot.slotType}
                      </option>
                    ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Duration (hours)</label>
                <input
                  type="number"
                  min="1"
                  value={offlineBookingData.hours}
                  onChange={(e) =>
                    setOfflineBookingData({ ...offlineBookingData, hours: Number(e.target.value) })
                  }
                  className="w-full px-4 py-3 rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                />
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => {
                  setShowOfflineBooking(false);
                  setSelectedLot(null);
                }}
                className="flex-1 py-3 border border-slate-300 rounded-lg text-slate-600 hover:bg-slate-50 transition font-medium"
              >
                Cancel
              </button>
              <button
                onClick={handleOfflineBooking}
                className="flex-1 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition font-medium"
              >
                Create Booking
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
