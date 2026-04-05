import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Music, LogOut, LayoutDashboard, Mic, Search } from 'lucide-react';
import useStore from '../../store/useStore';

const Navbar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, clearAuth } = useStore();

  const handleLogout = () => {
    clearAuth();
    window.dispatchEvent(new Event('auth-change'));
    navigate('/login');
  };

  const navLinks = {
    ADMIN: [{ to: '/admin', label: 'Dashboard', icon: LayoutDashboard }],
    ANNOTATOR: [{ to: '/annotate', label: 'Annotate', icon: Mic }],
    REVIEWER: [{ to: '/reviewer', label: 'Review', icon: Search }],
  };

  const links = navLinks[user?.role] || [];

  return (
    <nav className="sticky top-0 z-50 border-b border-[#1F2937] bg-[#111827]/95 backdrop-blur-sm">
      <div className="max-w-[1600px] mx-auto px-8 h-16 flex items-center justify-between">
        <div className="flex items-center gap-6">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="p-1.5 rounded-[8px]" style={{ background: 'linear-gradient(135deg,#3B82F6,#8B5CF6)' }}>
              <Music size={20} className="text-white" />
            </div>
            <span className="text-lg font-bold text-white tracking-tight">Guess What</span>
          </Link>
          <div className="hidden md:flex items-center gap-1">
            {links.map(({ to, label, icon: Icon }) => (
              <Link key={to} to={to}
                className={`flex items-center gap-2 px-3 py-2 rounded-[8px] text-sm font-medium transition-all duration-200 ${
                  location.pathname.startsWith(to) ? 'text-white bg-white/5' : 'text-gray-500 hover:text-gray-300 hover:bg-white/5'
                }`}>
                <Icon size={16} />{label}
              </Link>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="hidden sm:flex items-center gap-3">
            <div className="text-right">
              <p className="text-sm font-medium text-white leading-tight">{user?.name}</p>
              <p className="text-xs text-gray-500 leading-tight capitalize">{user?.role?.toLowerCase()}</p>
            </div>
            <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold"
              style={{ background: 'linear-gradient(135deg,#3B82F6,#8B5CF6)' }}>
              {user?.name?.charAt(0)?.toUpperCase()}
            </div>
          </div>
          <div className="w-px h-6 bg-[#1F2937]" />
          <button onClick={handleLogout}
            className="flex items-center gap-2 px-3 py-2 rounded-[8px] text-sm text-gray-500 hover:text-red-400 hover:bg-red-900/10 transition-all duration-200">
            <LogOut size={16} /><span className="hidden sm:inline">Sign out</span>
          </button>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
