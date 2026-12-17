import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UserPlus, Car, User } from 'lucide-react';
import Navbar from '../components/Navbar';
import Card from '../components/Card';
import Input from '../components/Input';
import Button from '../components/Button';
import { useAuth } from '../context/AuthContext';

const Register = () => {
  const [role, setRole] = useState('customer');
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    licenseNumber: '',
    vehicleCategory: 'mini',
    vehicleMake: 'Maruti Suzuki',
    vehicleModel: 'Swift',
    plateNumber: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { register, getHomeRouteForRole } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    if (error) setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setSubmitting(true);
    const res = await register({ ...formData, role });
    setSubmitting(false);

    if (res.success) {
      navigate(getHomeRouteForRole(res.user.role));
    } else {
      setError(res.message);
    }
  };

  return (
    <div className="min-h-screen bg-theme-auth text-stone-100 flex flex-col">
      <Navbar />

      <div className="flex-1 flex items-center justify-center p-4 py-10">
        <div className="w-full max-w-lg space-y-6">
          <div className="text-center">
            <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-orange-400 via-amber-300 to-orange-500 bg-clip-text text-transparent">
              Join RideNow SmartRide
            </h1>
            <p className="text-sm text-slate-400 mt-1.5">
              Choose whether you want to book rides or drive with us
            </p>
          </div>

          <Card>
            {/* Role Toggle */}
            <div className="grid grid-cols-2 gap-3 mb-6">
              <button
                type="button"
                onClick={() => setRole('customer')}
                className={`flex items-center justify-center gap-2 py-3 rounded-xl border text-sm font-bold transition-all ${role === 'customer'
                    ? 'bg-orange-500/15 border-orange-500 text-orange-300'
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
              >
                <User size={17} />
                I'm a Customer
              </button>
              <button
                type="button"
                onClick={() => setRole('driver')}
                className={`flex items-center justify-center gap-2 py-3 rounded-xl border text-sm font-bold transition-all ${role === 'driver'
                    ? 'bg-orange-500/15 border-orange-500 text-orange-300'
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
              >
                <Car size={17} />
                I'm a Rider
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="bg-red-500/10 border border-red-500/30 text-red-300 text-xs px-4 py-3 rounded-xl">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Full Name"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="Ananya Rao"
                  required
                />
                <Input
                  label="Phone Number"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="+91 98765 43210"
                />
              </div>

              <Input
                label="Email Address"
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="ananya@example.com"
                required
              />

              <Input
                label="Password"
                type="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="Min 6 characters"
                required
              />

              {role === 'driver' && (
                <div className="pt-4 mt-2 border-t border-slate-800 space-y-4">
                  <p className="text-xs font-bold uppercase tracking-widest text-orange-400">
                    Vehicle & License Details
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Input
                      label="License Number"
                      name="licenseNumber"
                      value={formData.licenseNumber}
                      onChange={handleChange}
                      placeholder="KA01-2023-0048192"
                      required
                    />
                    <Input
                      label="Plate Number"
                      name="plateNumber"
                      value={formData.plateNumber}
                      onChange={handleChange}
                      placeholder="KA01AB1234"
                      required
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                        Category
                      </label>
                      <select
                        name="vehicleCategory"
                        value={formData.vehicleCategory}
                        onChange={handleChange}
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-slate-100"
                      >
                        <option value="bike">Bike</option>
                        <option value="auto">Auto</option>
                        <option value="mini">Mini</option>
                        <option value="sedan">Sedan</option>
                        <option value="suv">SUV</option>
                      </select>
                    </div>
                    <Input
                      label="Make"
                      name="vehicleMake"
                      value={formData.vehicleMake}
                      onChange={handleChange}
                      placeholder="Honda"
                    />
                    <Input
                      label="Model"
                      name="vehicleModel"
                      value={formData.vehicleModel}
                      onChange={handleChange}
                      placeholder="City"
                    />
                  </div>
                </div>
              )}

              <Button type="submit" className="w-full" disabled={submitting}>
                <UserPlus size={16} />
                {submitting ? 'Creating Account...' : 'Create Account'}
              </Button>
            </form>
          </Card>

          <p className="text-center text-sm text-slate-400">
            Already have an account?{' '}
            <Link to="/login" className="text-orange-400 font-semibold hover:underline">
              Sign in here
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Register;
