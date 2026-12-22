import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Search,
  ShoppingBag,
  User,
  Menu,
  X,
  QrCode,
  Cake,
  Tag,
  Clock,
  LogOut,
  LayoutDashboard,
  Bell,
  MapPin,
} from 'lucide-react';
import { Logo } from './Logo';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { getDashboardPath } from '../utils/format';

export function Header({ onOpenQR }) {
  const { user, logout, unreadCount } = useAuth();
  const { count, setDrawerOpen } = useCart();
  const [search, setSearch] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const handleSearch = (e) => {
    e.preventDefault();
    navigate(`/menu${search.trim() ? `?search=${encodeURIComponent(search.trim())}` : ''}`);
    setMobileOpen(false);
  };

  const navLinks = [
    { to: '/', label: 'Home' },
    { to: '/menu', label: 'Menu' },
    { to: '/cake-booking', label: 'Custom Cakes', icon: Cake },
    { to: '/offers', label: 'Offers & Loyalty', icon: Tag },
    { to: '/qr-menu', label: 'QR Menu', icon: QrCode },
  ];

  const isActive = (to) => location.pathname === to;

  return (
    <header className="no-print sticky top-0 z-50 border-b border-[#E9B949]/30 bg-[#FFFDF9]/95 backdrop-blur-md">
      {/* Top golden strip */}
      <div className="bg-gradient-to-r from-[#31180B] via-[#452310] to-[#31180B] px-4 py-1.5 text-[11px] font-semibold text-[#FCEFD9]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1 text-[#F6D57A]">
              <MapPin className="h-3 w-3" /> Jubilee Hills, Hyderabad
            </span>
            <span className="hidden items-center gap-1 sm:inline-flex">
              <Clock className="h-3 w-3 text-[#FF9838]" /> Open Daily: 6:00 AM – 10:30 PM
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span className="rounded-full bg-[#F37021] px-2 py-0.5 text-[10px] font-extrabold text-white">
              FIRST50: 50% OFF
            </span>
            <Link to="/info/contact" className="hidden hover:text-[#F6D57A] sm:inline">
              Support
            </Link>
          </div>
        </div>
      </div>

      {/* Main Nav */}
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3">
        <Link to="/" className="shrink-0">
          <Logo size="md" />
        </Link>

        {/* Search Bar (Desktop) */}
        <form onSubmit={handleSearch} className="hidden max-w-md flex-1 items-center lg:flex">
          <div className="relative w-full">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7C4321]/70" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search dosa, pizza, cake, samosa, puffs..."
              className="w-full rounded-full border border-[#452310]/15 bg-[#FFF8EE] py-2 pl-10 pr-20 text-sm text-[#31180B] outline-none transition focus:border-[#F37021] focus:bg-white focus:ring-2 focus:ring-[#F37021]/15"
            />
            <button
              type="submit"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-full bg-[#F37021] px-3.5 py-1 text-xs font-bold text-white hover:bg-[#D9580E]"
            >
              Search
            </button>
          </div>
        </form>

        {/* Links (Desktop) */}
        <nav className="hidden items-center gap-1 xl:flex">
          {navLinks.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className={`rounded-xl px-3 py-2 text-sm font-semibold transition ${
                isActive(link.to)
                  ? 'bg-[#FCEFD9] text-[#D9580E]'
                  : 'text-[#452310] hover:bg-[#FFF3E1] hover:text-[#D9580E]'
              }`}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-2">
          {onOpenQR && (
            <button
              onClick={onOpenQR}
              title="Scan QR Code Menu"
              className="hidden h-10 w-10 items-center justify-center rounded-xl border border-[#E9B949]/40 bg-[#FFF8EE] text-[#452310] hover:border-[#F37021] hover:text-[#F37021] sm:flex"
            >
              <QrCode className="h-5 w-5" />
            </button>
          )}

          {/* Cart Button */}
          <button
            onClick={() => setDrawerOpen(true)}
            className="relative inline-flex h-10 items-center gap-2 rounded-xl bg-[#31180B] px-3.5 text-sm font-bold text-[#FFF8EE] transition hover:bg-[#452310]"
          >
            <ShoppingBag className="h-4 w-4 text-[#F6D57A]" />
            <span className="hidden sm:inline">Cart</span>
            <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#F37021] px-1 text-[11px] font-extrabold text-white">
              {count}
            </span>
          </button>

          {/* Auth Button */}
          {user ? (
            <div className="hidden items-center gap-1.5 sm:flex">
              <Link
                to={getDashboardPath(user.role)}
                className="relative inline-flex h-10 items-center gap-2 rounded-xl border border-[#F37021]/30 bg-[#FFF3E1] px-3 text-sm font-bold text-[#452310] hover:bg-[#FCEFD9]"
              >
                <LayoutDashboard className="h-4 w-4 text-[#F37021]" />
                <span className="max-w-[100px] truncate">{user.full_name.split(' ')[0]}</span>
                <span className="rounded bg-[#452310] px-1.5 py-0.5 text-[9px] uppercase text-[#F6D57A]">
                  {user.role}
                </span>
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-[9px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </Link>
              <button
                onClick={() => {
                  logout();
                  navigate('/');
                }}
                title="Logout"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#452310]/15 bg-white text-[#7C4321] hover:bg-rose-50 hover:text-rose-600"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <Link to="/login" className="btn-primary hidden sm:inline-flex">
              <User className="h-4 w-4" /> Login
            </Link>
          )}

          {/* Mobile Hamburger */}
          <button
            onClick={() => setMobileOpen((v) => !v)}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#452310]/15 bg-white text-[#31180B] xl:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-[#E9B949]/30 bg-[#FFFDF9] px-4 pb-4 pt-3 xl:hidden">
          <form onSubmit={handleSearch} className="mb-3 flex gap-2">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search products or categories..."
              className="input-bakery flex-1"
            />
            <button type="submit" className="btn-primary px-4">
              <Search className="h-4 w-4" />
            </button>
          </form>
          <div className="grid grid-cols-2 gap-2">
            {navLinks.map((l) => (
              <Link
                key={l.to}
                to={l.to}
                onClick={() => setMobileOpen(false)}
                className={`rounded-xl px-3 py-2.5 text-sm font-semibold ${
                  isActive(l.to) ? 'bg-[#F37021] text-white' : 'bg-[#FFF3E1] text-[#452310]'
                }`}
              >
                {l.label}
              </Link>
            ))}
            <Link
              to="/checkout"
              onClick={() => setMobileOpen(false)}
              className="rounded-xl bg-[#FFF3E1] px-3 py-2.5 text-sm font-semibold text-[#452310]"
            >
              Checkout ({count})
            </Link>
          </div>
          <div className="mt-3 flex flex-wrap gap-2 border-t border-[#E9B949]/25 pt-3">
            {user ? (
              <>
                <Link
                  to={getDashboardPath(user.role)}
                  onClick={() => setMobileOpen(false)}
                  className="btn-gold flex-1"
                >
                  <Bell className="h-4 w-4" /> {user.role.toUpperCase()} Dashboard
                </Link>
                <button
                  onClick={() => {
                    logout();
                    setMobileOpen(false);
                    navigate('/');
                  }}
                  className="btn-secondary"
                >
                  Logout
                </button>
              </>
            ) : (
              <Link to="/login" onClick={() => setMobileOpen(false)} className="btn-primary w-full">
                Login / Register (All Roles)
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
