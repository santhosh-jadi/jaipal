import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { User, Store, Shield, Bike, Lock, Mail, CheckCircle2, KeyRound } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getDashboardPath } from '../utils/format';
import { Logo } from '../components/Logo';

const ROLES = [
  { id: 'customer', label: 'Customer', icon: User, desc: 'Order treats, track delivery & earn points', demo: 'customer@shivambakery.in' },
  { id: 'owner', label: 'Owner', icon: Store, desc: 'Manage menu, stock, orders & revenue', demo: 'owner@shivambakery.in' },
  { id: 'admin', label: 'Admin', icon: Shield, desc: 'Full site control, users, offers & reports', demo: 'admin@shivambakery.in' },
  { id: 'delivery', label: 'Delivery', icon: Bike, desc: 'Accept deliveries & verify OTP drop-offs', demo: 'delivery@shivambakery.in' },
];

export function LoginPage() {
  const { login, register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [params] = useSearchParams();

  const [role, setRole] = useState(params.get('role') || 'customer');
  const [mode, setMode] = useState('login'); // login | register | forgot | reset | verify
  const [form, setForm] = useState({
    email: '',
    password: '',
    full_name: '',
    phone: '',
    date_of_birth: '',
    referral_code: '',
    vehicle_type: 'Electric Scooter',
    vehicle_number: '',
    rememberMe: true,
    token: '',
    newPassword: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [previewInfo, setPreviewInfo] = useState('');

  useEffect(() => {
    const r = params.get('role');
    if (r && ROLES.some((x) => x.id === r)) setRole(r);
    const verify = params.get('verify');
    const reset = params.get('reset');
    if (verify) {
      setMode('verify');
      setForm((f) => ({ ...f, token: verify }));
    } else if (reset) {
      setMode('reset');
      setForm((f) => ({ ...f, token: reset }));
    }
  }, [params]);

  const activeRoleMeta = ROLES.find((r) => r.id === role) || ROLES[0];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setPreviewInfo('');
    try {
      if (mode === 'login') {
        const res = await login(form.email, form.password, { rememberMe: form.rememberMe, expectedRole: role });
        toast.success(res.message);
        navigate(getDashboardPath(res.user.role));
      } else if (mode === 'register') {
        const res = await register({
          email: form.email,
          password: form.password,
          full_name: form.full_name,
          phone: form.phone,
          role,
          date_of_birth: form.date_of_birth || undefined,
          referral_code: form.referral_code || undefined,
          vehicle_type: form.vehicle_type,
          vehicle_number: form.vehicle_number,
          rememberMe: form.rememberMe,
        });
        toast.success(res.message);
        if (res.verificationTokenPreview) {
          setPreviewInfo(`Demo Email Verify Token: ${res.verificationTokenPreview}`);
        }
        navigate(getDashboardPath(res.user.role));
      } else if (mode === 'forgot') {
        const res = await api.post('/auth/forgot-password', { email: form.email });
        toast.success(res.message);
        if (res.resetTokenPreview) {
          setPreviewInfo(`Demo Reset Token: ${res.resetTokenPreview}`);
          setForm((f) => ({ ...f, token: res.resetTokenPreview }));
          setMode('reset');
        }
      } else if (mode === 'reset') {
        const res = await api.post('/auth/reset-password', { token: form.token, newPassword: form.newPassword });
        toast.success(res.message);
        setMode('login');
      } else if (mode === 'verify') {
        const res = await api.post('/auth/verify-email', { token: form.token });
        toast.success(res.message);
        setMode('login');
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const quickFillDemo = () => {
    setForm((f) => ({ ...f, email: activeRoleMeta.demo, password: 'Password@123' }));
    setMode('login');
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <div className="card-bakery grid overflow-hidden lg:grid-cols-12">
        {/* Left Branding Panel */}
        <div className="relative flex flex-col justify-between bg-[#31180B] p-8 text-[#FFF8EE] lg:col-span-5">
          <img src="/images/hero-bakery.jpg" alt="Bakery" className="absolute inset-0 h-full w-full object-cover opacity-20" />
          <div className="relative">
            <Logo size="lg" dark />
            <h1 className="mt-6 font-display text-3xl font-extrabold leading-tight">
              One Bakery. Four Dedicated Portals.
            </h1>
            <p className="mt-2 text-sm text-[#FCEFD9]/80">
              Secure role-based authentication with bcrypt hashing, JWT sessions, email verification & password recovery.
            </p>
          </div>

          <div className="relative mt-8 space-y-2">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#F6D57A]">Quick Demo Account</div>
            <div className="rounded-2xl border border-[#F6D57A]/30 bg-black/30 p-3.5 text-xs backdrop-blur">
              <div className="font-bold text-white">{activeRoleMeta.label}: {activeRoleMeta.demo}</div>
              <div className="mt-0.5 text-[#FCEFD9]/75">Password: <span className="font-mono">Password@123</span></div>
              <button onClick={quickFillDemo} className="mt-2.5 rounded-lg bg-[#E9B949] px-3 py-1 text-xs font-extrabold text-[#31180B] hover:brightness-105">
                Auto-fill {activeRoleMeta.label} Credentials
              </button>
            </div>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="p-6 sm:p-8 lg:col-span-7">
          {/* Role Switcher */}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {ROLES.map((r) => {
              const Icon = r.icon;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => {
                    setRole(r.id);
                    setPreviewInfo('');
                  }}
                  className={`flex flex-col items-center gap-1 rounded-2xl border p-2.5 text-xs font-bold transition ${
                    role === r.id
                      ? 'border-[#F37021] bg-[#FFF3E1] text-[#D9580E] shadow-card'
                      : 'border-[#452310]/10 bg-white text-[#7C4321] hover:border-[#F37021]/40'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {r.label}
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-xs font-semibold text-[#7C4321]">{activeRoleMeta.desc}</p>

          {/* Mode Tabs */}
          <div className="mt-5 flex gap-2 border-b border-[#E9B949]/30 pb-3">
            {[
              { id: 'login', label: 'Sign In' },
              { id: 'register', label: 'Create Account' },
              { id: 'forgot', label: 'Forgot Password' },
              { id: 'verify', label: 'Verify Email' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMode(tab.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                  mode === tab.id ? 'bg-[#31180B] text-[#F6D57A]' : 'text-[#7C4321] hover:bg-[#FCEFD9]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {previewInfo && (
            <div className="mt-4 rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-xs font-semibold text-emerald-800 break-all">
              {previewInfo}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {mode === 'register' && (
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-[#7C4321]">Full Name</label>
                  <input value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} required className="input-bakery" placeholder="Your name" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-[#7C4321]">Phone Number</label>
                  <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="input-bakery" placeholder="+91 98765 43210" />
                </div>
              </div>
            )}

            {['login', 'register', 'forgot'].includes(mode) && (
              <div>
                <label className="mb-1 inline-flex items-center gap-1 text-xs font-bold uppercase text-[#7C4321]">
                  <Mail className="h-3.5 w-3.5" /> Email Address
                </label>
                <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required className="input-bakery" placeholder={`${role}@shivambakery.in`} />
              </div>
            )}

            {['login', 'register'].includes(mode) && (
              <div>
                <label className="mb-1 inline-flex items-center gap-1 text-xs font-bold uppercase text-[#7C4321]">
                  <Lock className="h-3.5 w-3.5" /> Password
                </label>
                <input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required minLength={6} className="input-bakery" placeholder="Minimum 6 characters" />
              </div>
            )}

            {mode === 'register' && role === 'customer' && (
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-[#7C4321]">Date of Birth (Birthday Reward!)</label>
                  <input type="date" value={form.date_of_birth} onChange={(e) => setForm({ ...form, date_of_birth: e.target.value })} className="input-bakery" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-[#7C4321]">Referral Code (Optional)</label>
                  <input value={form.referral_code} onChange={(e) => setForm({ ...form, referral_code: e.target.value.toUpperCase() })} className="input-bakery font-mono uppercase" placeholder="e.g., ANANYA100" />
                </div>
              </div>
            )}

            {mode === 'register' && role === 'delivery' && (
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-[#7C4321]">Vehicle Type</label>
                  <select value={form.vehicle_type} onChange={(e) => setForm({ ...form, vehicle_type: e.target.value })} className="input-bakery">
                    <option>Electric Scooter</option>
                    <option>Bike</option>
                    <option>Bicycle</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-[#7C4321]">Vehicle Number</label>
                  <input value={form.vehicle_number} onChange={(e) => setForm({ ...form, vehicle_number: e.target.value })} className="input-bakery" placeholder="TS-09-EV-1234" />
                </div>
              </div>
            )}

            {(mode === 'reset' || mode === 'verify') && (
              <div>
                <label className="mb-1 inline-flex items-center gap-1 text-xs font-bold uppercase text-[#7C4321]">
                  <KeyRound className="h-3.5 w-3.5" /> {mode === 'reset' ? 'Reset Token' : 'Verification Token'}
                </label>
                <input value={form.token} onChange={(e) => setForm({ ...form, token: e.target.value })} required className="input-bakery font-mono" placeholder="Paste token from email" />
              </div>
            )}

            {mode === 'reset' && (
              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-[#7C4321]">New Password</label>
                <input type="password" value={form.newPassword} onChange={(e) => setForm({ ...form, newPassword: e.target.value })} required minLength={6} className="input-bakery" placeholder="Enter new password" />
              </div>
            )}

            {mode === 'login' && (
              <div className="flex items-center justify-between text-xs">
                <label className="inline-flex cursor-pointer items-center gap-2 font-semibold text-[#452310]">
                  <input type="checkbox" checked={form.rememberMe} onChange={(e) => setForm({ ...form, rememberMe: e.target.checked })} className="accent-[#F37021]" />
                  Remember me (30 days)
                </label>
                <button type="button" onClick={() => setMode('forgot')} className="font-bold text-[#D9580E] hover:underline">
                  Forgot password?
                </button>
              </div>
            )}

            <button type="submit" disabled={submitting} className="btn-primary w-full py-3 text-sm">
              <CheckCircle2 className="h-4 w-4" />
              {submitting
                ? 'Please wait...'
                : mode === 'login'
                ? `Sign In as ${activeRoleMeta.label}`
                : mode === 'register'
                ? `Register ${activeRoleMeta.label} Account`
                : mode === 'forgot'
                ? 'Send Password Reset Link'
                : mode === 'reset'
                ? 'Reset Password'
                : 'Verify Email Address'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
