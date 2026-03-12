import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { MapPin, Clock, Shield, DollarSign, Car, Users } from 'lucide-react';

export const LandingPage = () => {
  const navigate = useNavigate();
  const { login, register } = useAuth();
  const [showLogin, setShowLogin] = useState(true);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'USER' as 'USER' | 'OWNER',
    phone: '',
  });
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (showLogin) {
      const success = await login(formData.email, formData.password);
      if (success) {
        navigate('/dashboard');
      } else {
        setError('Invalid credentials');
      }
    } else {
      const success = await register(
        formData.name,
        formData.email,
        formData.password,
        formData.role,
        formData.phone
      );
      if (success) {
        navigate('/dashboard');
      } else {
        setError('Email already exists');
      }
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-100">
      <nav className="bg-white/80 backdrop-blur-md border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-2">
              <Car className="w-8 h-8 text-blue-600" />
              <span className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-cyan-600 bg-clip-text text-transparent">
                ParkEasy
              </span>
            </div>
            <div className="flex gap-4">
              <button
                onClick={() => setShowLogin(true)}
                className={`px-6 py-2 rounded-lg font-medium transition-all ${
                  showLogin
                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30'
                    : 'text-slate-600 hover:text-blue-600'
                }`}
              >
                Login
              </button>
              <button
                onClick={() => setShowLogin(false)}
                className={`px-6 py-2 rounded-lg font-medium transition-all ${
                  !showLogin
                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30'
                    : 'text-slate-600 hover:text-blue-600'
                }`}
              >
                Register
              </button>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          <div>
            <h1 className="text-5xl font-bold text-slate-900 leading-tight mb-6">
              Find Your Perfect
              <span className="block bg-gradient-to-r from-blue-600 to-cyan-600 bg-clip-text text-transparent">
                Parking Spot
              </span>
            </h1>
            <p className="text-xl text-slate-600 mb-8">
              Smart parking solutions for modern cities. Find, book, and manage parking slots in real-time.
            </p>

            <div className="grid sm:grid-cols-2 gap-4 mb-8">
              <div className="flex items-start gap-3 p-4 bg-white rounded-xl shadow-sm border border-slate-100">
                <MapPin className="w-6 h-6 text-blue-600 flex-shrink-0 mt-1" />
                <div>
                  <h3 className="font-semibold text-slate-900">Real-time Availability</h3>
                  <p className="text-sm text-slate-600">Find available spots near you instantly</p>
                </div>
              </div>
              <div className="flex items-start gap-3 p-4 bg-white rounded-xl shadow-sm border border-slate-100">
                <Clock className="w-6 h-6 text-blue-600 flex-shrink-0 mt-1" />
                <div>
                  <h3 className="font-semibold text-slate-900">Easy Booking</h3>
                  <p className="text-sm text-slate-600">Reserve your spot in seconds</p>
                </div>
              </div>
              <div className="flex items-start gap-3 p-4 bg-white rounded-xl shadow-sm border border-slate-100">
                <Shield className="w-6 h-6 text-blue-600 flex-shrink-0 mt-1" />
                <div>
                  <h3 className="font-semibold text-slate-900">Secure Payment</h3>
                  <p className="text-sm text-slate-600">Safe and encrypted transactions</p>
                </div>
              </div>
              <div className="flex items-start gap-3 p-4 bg-white rounded-xl shadow-sm border border-slate-100">
                <DollarSign className="w-6 h-6 text-blue-600 flex-shrink-0 mt-1" />
                <div>
                  <h3 className="font-semibold text-slate-900">Best Prices</h3>
                  <p className="text-sm text-slate-600">Competitive rates across the city</p>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-6 text-sm text-slate-600">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-blue-600" />
                <span>10,000+ Active Users</span>
              </div>
              <div className="flex items-center gap-2">
                <Car className="w-5 h-5 text-blue-600" />
                <span>500+ Parking Lots</span>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-2xl p-8 border border-slate-200">
            <h2 className="text-2xl font-bold text-slate-900 mb-6">
              {showLogin ? 'Welcome Back' : 'Create Account'}
            </h2>

            {error && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {!showLogin && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">Full Name</label>
                    <input
                      type="text"
                      required
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="w-full px-4 py-3 rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition"
                      placeholder="John Doe"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">Phone Number</label>
                    <input
                      type="tel"
                      required
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      className="w-full px-4 py-3 rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition"
                      placeholder="+1234567890"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Email Address</label>
                <input
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full px-4 py-3 rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition"
                  placeholder="you@example.com"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Password</label>
                <input
                  type="password"
                  required
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="w-full px-4 py-3 rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition"
                  placeholder="••••••••"
                />
              </div>

              {!showLogin && (
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">I am a</label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, role: 'USER' })}
                      className={`py-3 px-4 rounded-lg font-medium border-2 transition ${
                        formData.role === 'USER'
                          ? 'border-blue-600 bg-blue-50 text-blue-600'
                          : 'border-slate-300 text-slate-600 hover:border-slate-400'
                      }`}
                    >
                      User
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, role: 'OWNER' })}
                      className={`py-3 px-4 rounded-lg font-medium border-2 transition ${
                        formData.role === 'OWNER'
                          ? 'border-blue-600 bg-blue-50 text-blue-600'
                          : 'border-slate-300 text-slate-600 hover:border-slate-400'
                      }`}
                    >
                      Parking Owner
                    </button>
                  </div>
                </div>
              )}

              <button
                type="submit"
                className="w-full bg-gradient-to-r from-blue-600 to-cyan-600 text-white py-3 rounded-lg font-semibold hover:shadow-lg hover:shadow-blue-600/30 transition-all"
              >
                {showLogin ? 'Sign In' : 'Create Account'}
              </button>
            </form>

            <div className="mt-6 text-center text-sm text-slate-600">
              {showLogin ? "Don't have an account? " : 'Already have an account? '}
              <button
                onClick={() => {
                  setShowLogin(!showLogin);
                  setError('');
                }}
                className="text-blue-600 font-medium hover:underline"
              >
                {showLogin ? 'Register' : 'Login'}
              </button>
            </div>

            <div className="mt-6 pt-6 border-t border-slate-200">
              <p className="text-xs text-slate-500 text-center mb-3">Demo accounts:</p>
              <div className="text-xs text-slate-600 space-y-1">
                <div>Admin: admin@parking.com</div>
                <div>Owner: owner@parking.com</div>
                <div>User: user@parking.com</div>
                <div className="text-slate-500 italic">Password: admin123 / owner123 / user123</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
