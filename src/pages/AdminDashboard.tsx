import { useState, useEffect } from 'react';
import { storage } from '../utils/storage';
import { ParkingLot, User, Booking } from '../types';
import { CheckCircle, XCircle, Users, Building2, Calendar, DollarSign, TrendingUp } from 'lucide-react';
import { useSocket } from '../context/SocketContext';

export const AdminDashboard = () => {
  const { socket } = useSocket();
  const [lots, setLots] = useState<ParkingLot[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [selectedLot, setSelectedLot] = useState<ParkingLot | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [showRejectModal, setShowRejectModal] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (socket) {
      socket.on('lotStatusUpdate', (data) => {
        console.log('Admin: Lot status update received:', data);
        loadData(); // Reload data when lot status changes
      });

      return () => {
        socket.off('lotStatusUpdate');
      };
    }
  }, [socket]);

  const loadData = async () => {
    try {
      const [allLots, allUsers, allBookings] = await Promise.all([
        storage.getLots(),
        storage.getUsers(),
        storage.getBookings(),
      ]);
      setLots(allLots.data);
      setUsers(allUsers);
      setBookings(allBookings.data);
    } catch (error) {
      console.error('Error loading admin data:', error);
    }
  };

  const handleApprove = async (lot: ParkingLot) => {
    try {
      const response = await fetch(`http://localhost:5000/api/lots/${lot.id}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({ status: 'APPROVED' }),
      });

      if (response.ok) {
        // Create notification for owner
        await storage.createNotification({
          recipientId: lot.ownerId,
          type: 'LOT_APPROVED',
          message: `Your parking lot "${lot.name}" has been approved!`,
        });

        loadData();
        alert('Parking lot approved!');
      } else {
        const errorData = await response.json();
        alert(`Failed to approve parking lot: ${errorData.message || 'Unknown error'}`);
      }
    } catch (error) {
      console.error('Error approving lot:', error);
      alert('Failed to approve parking lot');
    }
  };

  const handleReject = async () => {
    if (!selectedLot || !rejectionReason.trim()) {
      alert('Please provide a rejection reason');
      return;
    }

    try {
      const response = await fetch(`http://localhost:5000/api/lots/${selectedLot.id}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({ status: 'REJECTED', rejectionReason }),
      });

      if (response.ok) {
        // Create notification for owner
        await storage.createNotification({
          recipientId: selectedLot.ownerId,
          type: 'LOT_REJECTED',
          message: `Your parking lot "${selectedLot.name}" was rejected. Reason: ${rejectionReason}`,
        });

        setShowRejectModal(false);
        setSelectedLot(null);
        setRejectionReason('');
        loadData();
        alert('Parking lot rejected');
      } else {
        const errorData = await response.json();
        alert(`Failed to reject parking lot: ${errorData.message || 'Unknown error'}`);
      }
    } catch (error) {
      console.error('Error rejecting lot:', error);
      alert('Failed to reject parking lot');
    }
  };

  const pendingLots = lots.filter((l) => l.status === 'PENDING');
  const approvedLots = lots.filter((l) => l.status === 'APPROVED');
  const totalRevenue = bookings.reduce((acc, b) => {
    const lot = lots.find((l) => l.id === b.lotId);
    const hours = (new Date(b.endTime).getTime() - new Date(b.startTime).getTime()) / 3600000;
    return acc + (lot?.pricePerHour || 0) * hours;
  }, 0);

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900 mb-2">Admin Dashboard</h1>
          <p className="text-slate-600">Manage parking lots, users, and system analytics</p>
        </div>

        <div className="grid md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600 mb-1">Total Users</p>
                <p className="text-3xl font-bold text-slate-900">
                  {users.filter((u) => u.role === 'USER').length}
                </p>
              </div>
              <Users className="w-12 h-12 text-blue-600 opacity-20" />
            </div>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600 mb-1">Parking Lots</p>
                <p className="text-3xl font-bold text-slate-900">{approvedLots.length}</p>
              </div>
              <Building2 className="w-12 h-12 text-blue-600 opacity-20" />
            </div>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600 mb-1">Total Bookings</p>
                <p className="text-3xl font-bold text-slate-900">{bookings.length}</p>
              </div>
              <Calendar className="w-12 h-12 text-blue-600 opacity-20" />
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
        </div>

        {pendingLots.length > 0 && (
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 mb-8">
            <div className="p-6 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-yellow-500 rounded-full animate-pulse"></div>
                <h2 className="text-xl font-semibold text-slate-900">
                  Pending Approvals ({pendingLots.length})
                </h2>
              </div>
            </div>
            <div className="p-6">
              <div className="space-y-4">
                {pendingLots.map((lot) => {
                  const owner = users.find((u) => u.id === lot.ownerId);
                  return (
                    <div
                      key={lot.id}
                      className="p-6 border-2 border-yellow-200 bg-yellow-50 rounded-xl"
                    >
                      <div className="flex justify-between items-start mb-4">
                        <div>
                          <h3 className="text-lg font-semibold text-slate-900">{lot.name}</h3>
                          <p className="text-sm text-slate-600 mt-1">{lot.address}</p>
                          <div className="mt-2 flex items-center gap-4 text-sm text-slate-600">
                            <span>
                              <strong>Owner:</strong> {owner?.name}
                            </span>
                            <span>
                              <strong>Contact:</strong> {owner?.phone}
                            </span>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-2xl font-bold text-blue-600">
                            ${lot.pricePerHour}/hr
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-4 mb-4 pb-4 border-b border-yellow-200">
                        <div className="text-sm">
                          <span className="text-slate-600">Total Slots: </span>
                          <span className="font-semibold text-slate-900">{lot.totalSlots}</span>
                        </div>
                        <div className="text-sm">
                          <span className="text-slate-600">Timings: </span>
                          <span className="font-semibold text-slate-900">{lot.timings}</span>
                        </div>
                        <div className="text-sm">
                          <span className="text-slate-600">Submitted: </span>
                          <span className="font-semibold text-slate-900">
                            {new Date(lot.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                      </div>

                      <div className="flex gap-3">
                        <button
                          onClick={() => handleApprove(lot)}
                          className="flex-1 flex items-center justify-center gap-2 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition font-medium"
                        >
                          <CheckCircle className="w-5 h-5" />
                          Approve
                        </button>
                        <button
                          onClick={() => {
                            setSelectedLot(lot);
                            setShowRejectModal(true);
                          }}
                          className="flex-1 flex items-center justify-center gap-2 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition font-medium"
                        >
                          <XCircle className="w-5 h-5" />
                          Reject
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        <div className="grid lg:grid-cols-2 gap-8">
          <div className="bg-white rounded-xl shadow-sm border border-slate-200">
            <div className="p-6 border-b border-slate-200">
              <h2 className="text-xl font-semibold text-slate-900">Recent Users</h2>
            </div>
            <div className="p-6">
              <div className="space-y-3">
                {users.slice(-5).reverse().map((user) => (
                  <div
                    key={user.id}
                    className="flex items-center justify-between p-4 bg-slate-50 rounded-lg"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-cyan-600 rounded-full flex items-center justify-center text-white font-semibold">
                        {user.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div className="font-medium text-slate-900">{user.name}</div>
                        <div className="text-sm text-slate-500">{user.email}</div>
                      </div>
                    </div>
                    <span className="text-xs px-3 py-1 bg-blue-100 text-blue-700 rounded-full font-medium capitalize">
                      {user.role.toLowerCase()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-slate-200">
            <div className="p-6 border-b border-slate-200">
              <h2 className="text-xl font-semibold text-slate-900">System Analytics</h2>
            </div>
            <div className="p-6 space-y-4">
              <div className="flex items-center justify-between p-4 bg-blue-50 rounded-lg">
                <div className="flex items-center gap-3">
                  <TrendingUp className="w-8 h-8 text-blue-600" />
                  <div>
                    <div className="text-sm text-slate-600">Avg Occupancy Rate</div>
                    <div className="text-2xl font-bold text-slate-900">73%</div>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between p-4 bg-green-50 rounded-lg">
                <div className="flex items-center gap-3">
                  <DollarSign className="w-8 h-8 text-green-600" />
                  <div>
                    <div className="text-sm text-slate-600">Revenue This Month</div>
                    <div className="text-2xl font-bold text-slate-900">${(totalRevenue * 1.5).toFixed(0)}</div>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between p-4 bg-purple-50 rounded-lg">
                <div className="flex items-center gap-3">
                  <Building2 className="w-8 h-8 text-purple-600" />
                  <div>
                    <div className="text-sm text-slate-600">Total Parking Owners</div>
                    <div className="text-2xl font-bold text-slate-900">
                      {users.filter((u) => u.role === 'OWNER').length}
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between p-4 bg-cyan-50 rounded-lg">
                <div className="flex items-center gap-3">
                  <Calendar className="w-8 h-8 text-cyan-600" />
                  <div>
                    <div className="text-sm text-slate-600">Active Bookings</div>
                    <div className="text-2xl font-bold text-slate-900">
                      {bookings.filter((b) => b.status === 'CONFIRMED').length}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {showRejectModal && selectedLot && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-8 max-w-md w-full">
            <h2 className="text-2xl font-bold text-slate-900 mb-4">Reject Parking Lot</h2>
            <p className="text-slate-600 mb-4">
              Please provide a reason for rejecting <strong>{selectedLot.name}</strong>:
            </p>
            <textarea
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              className="w-full px-4 py-3 rounded-lg border border-slate-300 focus:ring-2 focus:ring-red-500 focus:border-transparent outline-none"
              rows={4}
              placeholder="Enter rejection reason..."
            />
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => {
                  setShowRejectModal(false);
                  setSelectedLot(null);
                  setRejectionReason('');
                }}
                className="flex-1 py-3 border border-slate-300 rounded-lg text-slate-600 hover:bg-slate-50 transition font-medium"
              >
                Cancel
              </button>
              <button
                onClick={handleReject}
                className="flex-1 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition font-medium"
              >
                Confirm Rejection
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
