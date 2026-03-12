import { useState, useEffect } from 'react';
import { storage } from '../utils/storage';
import { Notification } from '../types';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { Bell, CheckCircle, Clock, Loader } from 'lucide-react';

export const NotificationsPage = () => {
  const { user } = useAuth();
  const { socket } = useSocket();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadNotifications();
  }, [user]);

  useEffect(() => {
    if (socket) {
      socket.on('notification', (notification) => {
        if (notification.recipientId === user?.id) {
          setNotifications(prev => [notification, ...prev]);
        }
      });

      return () => {
        socket.off('notification');
      };
    }
  }, [socket, user]);

  const loadNotifications = async () => {
    try {
      setLoading(true);
      const allNotifications = await storage.getNotifications();
      const userNotifications = allNotifications
        .filter((n) => n.recipientId === user?.id)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      setNotifications(userNotifications);
    } catch (error) {
      console.error('Error loading notifications:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleMarkAsRead = async (notificationId: string) => {
    const success = await storage.markNotificationRead(notificationId);
    if (success) {
      loadNotifications();
    }
  };

  const handleMarkAllAsRead = async () => {
    const unreadNotifications = notifications.filter((n) => n.status === 'UNREAD');
    const promises = unreadNotifications.map((n) => storage.markNotificationRead(n.id));
    await Promise.all(promises);
    loadNotifications();
  };

  const unreadCount = notifications.filter((n) => n.status === 'UNREAD').length;

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 mb-2">Notifications</h1>
            <p className="text-slate-600">
              {unreadCount > 0 ? `You have ${unreadCount} unread notification${unreadCount > 1 ? 's' : ''}` : 'All caught up!'}
            </p>
          </div>
          {unreadCount > 0 && (
            <button
              onClick={handleMarkAllAsRead}
              className="flex items-center gap-2 px-4 py-2 text-blue-600 hover:bg-blue-50 rounded-lg transition font-medium"
            >
              <CheckCircle className="w-4 h-4" />
              Mark all as read
            </button>
          )}
        </div>

        {loading ? (
          <div className="flex justify-center py-8">
            <Loader className="w-8 h-8 animate-spin text-blue-600" />
          </div>
        ) : notifications.length === 0 ? (
          <div className="bg-white rounded-xl p-12 text-center shadow-sm border border-slate-200">
            <Bell className="w-16 h-16 text-slate-300 mx-auto mb-4" />
            <p className="text-slate-500 text-lg">No notifications yet</p>
            <p className="text-slate-400 text-sm mt-2">We'll notify you when something important happens</p>
          </div>
        ) : (
          <div className="space-y-3">
            {notifications.map((notification) => (
              <div
                key={notification.id}
                className={`bg-white rounded-xl p-6 shadow-sm border transition-all ${
                  notification.status === 'UNREAD'
                    ? 'border-blue-200 border-l-4 border-l-blue-600'
                    : 'border-slate-200'
                }`}
              >
                <div className="flex justify-between items-start gap-4">
                  <div className="flex-1">
                    <div className="flex items-start gap-3">
                      <div
                        className={`p-2 rounded-lg ${
                          notification.status === 'UNREAD' ? 'bg-blue-100' : 'bg-slate-100'
                        }`}
                      >
                        {notification.type === 'LOT_REGISTRATION' && <Bell className="w-5 h-5 text-blue-600" />}
                        {notification.type === 'LOT_APPROVED' && <CheckCircle className="w-5 h-5 text-green-600" />}
                        {notification.type === 'LOT_REJECTED' && <Clock className="w-5 h-5 text-red-600" />}
                        {!['LOT_REGISTRATION', 'LOT_APPROVED', 'LOT_REJECTED'].includes(notification.type) && (
                          <Bell className="w-5 h-5 text-slate-600" />
                        )}
                      </div>
                      <div className="flex-1">
                        <p className="text-slate-900 font-medium mb-1">{notification.message}</p>
                        <div className="flex items-center gap-3 text-sm text-slate-500">
                          <span>{new Date(notification.createdAt).toLocaleString()}</span>
                          <span className="w-1 h-1 bg-slate-300 rounded-full"></span>
                          <span className="capitalize">{notification.type.replace(/_/g, ' ').toLowerCase()}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {notification.status === 'UNREAD' && (
                    <button
                      onClick={() => handleMarkAsRead(notification.id)}
                      className="px-3 py-1 text-sm text-blue-600 hover:bg-blue-50 rounded-lg transition font-medium"
                    >
                      Mark as read
                    </button>
                  )}
                </div>

                {notification.status === 'UNREAD' && (
                  <div className="absolute top-6 right-6 w-2 h-2 bg-blue-600 rounded-full"></div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
