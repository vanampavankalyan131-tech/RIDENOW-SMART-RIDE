import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogIn, User, Car, ShieldCheck } from 'lucide-react';
import Navbar from '../components/Navbar';
import Card from '../components/Card';
import Input from '../components/Input';
import Button from '../components/Button';
import { useAuth } from '../context/AuthContext';

const DEMO_ACCOUNTS = [
  {
    label: 'Customer Demo',
    email: 'sneha.customer@ridenow.com',
    password: 'password123',
    icon: User,
    hint: 'Book rides, buses & wallet',
  },
  {
    label: 'Driver Demo',
    email: 'driver@ridenow.com',
    password: 'password123',
    icon: Car,
    hint: 'Accept & complete rides',
  },
  {
    label: 'Admin Demo',
    email: 'admin@ridenow.com',
    password: 'password123',
    icon: ShieldCheck,
    hint: 'Verify drivers & manage fleet',
  },
];

const Login = () => {
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { login, getHomeRouteForRole } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    const res = await login(formData.email, formData.password);
    setSubmitting(false);

    if (res.success) {
      navigate(getHomeRouteForRole(res.user.role));
    } else {
      setError(res.message);
    }
  };

  const handleDemoLogin = async (account) => {
    setFormData({ email: account.email, password: account.password });
    setError('');
    setSubmitting(true);
    const res = await login(account.email, account.password);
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

      <div className="flex-1 flex items-center justify-center p-4 py-12">
        <div className="w-full max-w-md space-y-6">
          <div className="text-center">
            <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-orange-400 via-amber-300 to-orange-500 bg-clip-text text-transparent">
              Sign in to RideNow
            </h1>
            <p className="text-sm text-slate-400 mt-1.5">
              Access your Customer, Driver Partner, or Admin workspace
            </p>
          </div>

          <Card>
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="bg-red-500/10 border border-red-500/30 text-red-300 text-xs px-4 py-3 rounded-xl">
                  {error}
                </div>
              )}

              <Input
                label="Email Address"
                type="email"
                name="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="you@example.com"
                required
              />

              <Input
                label="Password"
                type="password"
                name="password"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                placeholder="••••••••"
                required
              />

              <Button type="submit" className="w-full" disabled={submitting}>
                <LogIn size={16} />
                {submitting ? 'Signing In...' : 'Sign In'}
              </Button>
            </form>

            {/* Quick Demo Login Buttons */}
            <div className="mt-6 pt-5 border-t border-slate-800 space-y-3">
              <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400 text-center">
                One-Click Demo Access
              </p>
              <div className="grid grid-cols-1 gap-2">
                {DEMO_ACCOUNTS.map((acc) => {
                  const Icon = acc.icon;
                  return (
                    <button
                      key={acc.email}
                      type="button"
                      disabled={submitting}
                      onClick={() => handleDemoLogin(acc)}
                      className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-800 hover:border-orange-500/40 transition-all text-left"
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="p-1.5 rounded-lg bg-orange-500/15 text-orange-400">
                          <Icon size={15} />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-slate-100">{acc.label}</p>
                          <p className="text-[11px] text-slate-400">{acc.hint}</p>
                        </div>
                      </div>
                      <span className="text-[11px] font-mono text-orange-400">
                        {acc.email}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </Card>

          <p className="text-center text-sm text-slate-400">
            New to RideNow?{' '}
            <Link to="/register" className="text-orange-400 font-semibold hover:underline">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
