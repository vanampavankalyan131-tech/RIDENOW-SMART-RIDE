import React from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Car,
  ShieldCheck,
  Wallet,
  LogOut,
  Navigation,
  Home as HomeIcon,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Button from './Button';
import Badge from './Badge';

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navLinkClass = ({ isActive }) =>
    `flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium transition-all ${isActive
      ? 'bg-orange-500/15 text-orange-300 border border-orange-500/35'
      : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
    }`;

  return (
    <header className="glass sticky top-0 z-40 border-b border-slate-800/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-orange-500 to-amber-400 flex items-center justify-center text-slate-950 font-extrabold shadow-lg shadow-orange-500/25 font-display">
            R
          </div>
          <div>
            <span className="text-lg font-extrabold font-display tracking-tight bg-gradient-to-r from-orange-300 via-amber-200 to-orange-400 bg-clip-text text-transparent">
              RideNow
            </span>
            <span className="hidden sm:inline-block ml-1.5 text-[10px] uppercase tracking-widest px-1.5 py-0.5 rounded bg-orange-500/15 text-orange-300 border border-orange-500/30">
              SmartRide
            </span>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-1.5">
          {user?.role === 'customer' && (
            <NavLink to="/customer" className={navLinkClass}>
              <Car size={16} />
              <span>Book Ride</span>
            </NavLink>
          )}

          {user?.role === 'driver' && (
            <NavLink to="/driver" className={navLinkClass}>
              <Navigation size={16} />
              <span>Driver Console</span>
            </NavLink>
          )}

          {user?.role === 'admin' && (
            <NavLink to="/admin" className={navLinkClass}>
              <ShieldCheck size={16} />
              <span>Admin Panel</span>
            </NavLink>
          )}
        </nav>

        <div className="flex items-center gap-3">
          {user ? (
            <>
              <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900/90 border border-slate-700/80 text-xs">
                <Wallet size={14} className="text-orange-400" />
                <span className="text-slate-400">Wallet:</span>
                <span className="font-bold text-orange-300">
                  ₹{Number(user.walletBalance || 0).toLocaleString()}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <div className="text-right hidden lg:block">
                  <p className="text-xs font-semibold text-slate-100 leading-tight">
                    {user.name}
                  </p>
                  <Badge variant="info" className="text-[10px] py-0 px-1.5 mt-0.5 uppercase">
                    {user.role}
                  </Badge>
                </div>
                <Button variant="outline" size="sm" onClick={handleLogout}>
                  <LogOut size={14} />
                  <span className="hidden sm:inline">Logout</span>
                </Button>
                <NavLink to="/" end className={navLinkClass}>
                  <HomeIcon size={16} />
                  <span className="hidden sm:inline">Home</span>
                </NavLink>
              </div>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link to="/login">
                <Button variant="outline" size="sm">
                  Sign In
                </Button>
              </Link>
              <Link to="/register">
                <Button size="sm">Get Started</Button>
              </Link>
              <NavLink to="/" end className={navLinkClass}>
                <HomeIcon size={16} />
                <span className="hidden sm:inline">Home</span>
              </NavLink>
            </div>
          )}
        </div>
      </div>

      {/* Mobile bottom/secondary quick links */}
      <div className="md:hidden flex items-center gap-1 px-4 pb-2 overflow-x-auto">
        {user?.role === 'customer' && (
          <NavLink to="/customer" className={navLinkClass}>
            Book Ride
          </NavLink>
        )}
        {user?.role === 'driver' && (
          <NavLink to="/driver" className={navLinkClass}>
            Driver
          </NavLink>
        )}
        {user?.role === 'admin' && (
          <NavLink to="/admin" className={navLinkClass}>
            Admin
          </NavLink>
        )}
        <NavLink to="/" end className={navLinkClass}>
          Home
        </NavLink>
      </div>
    </header>
  );
};

export default Navbar;
