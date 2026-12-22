import { Star, Loader2 } from 'lucide-react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ORDER_STATUS_META, getDashboardPath } from '../utils/format';

export function LoadingSpinner({ label = 'Baking fresh data...' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-[#7C4321]">
      <Loader2 className="h-8 w-8 animate-spin text-[#F37021]" />
      <p className="text-sm font-semibold">{label}</p>
    </div>
  );
}

export function StatusBadge({ status }) {
  const meta = ORDER_STATUS_META[status] || {
    label: String(status || '').replace(/_/g, ' '),
    color: 'bg-stone-100 text-stone-700 border-stone-200',
  };
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-bold capitalize ${meta.color}`}>
      {meta.label}
    </span>
  );
}

export function StarRating({ value = 0, count, size = 'sm', interactive = false, onChange }) {
  const stars = [1, 2, 3, 4, 5];
  const cls = size === 'md' ? 'h-5 w-5' : size === 'lg' ? 'h-6 w-6' : 'h-3.5 w-3.5';
  return (
    <div className="inline-flex items-center gap-1">
      {stars.map((s) => (
        <button
          key={s}
          type="button"
          disabled={!interactive}
          onClick={() => interactive && onChange?.(s)}
          className={interactive ? 'transition hover:scale-110' : 'cursor-default'}
        >
          <Star
            className={`${cls} ${s <= Math.round(value) ? 'fill-[#E9B949] text-[#D49A24]' : 'text-[#452310]/20'}`}
          />
        </button>
      ))}
      {count !== undefined && <span className="ml-1 text-xs font-semibold text-[#7C4321]">({count})</span>}
    </div>
  );
}

export function StatCard({ title, value, subtitle, icon: Icon, accent = 'orange' }) {
  const accents = {
    orange: 'from-[#F37021]/15 to-[#F37021]/5 text-[#D9580E]',
    gold: 'from-[#E9B949]/25 to-[#E9B949]/5 text-[#B07D16]',
    cocoa: 'from-[#452310]/15 to-[#452310]/5 text-[#452310]',
    emerald: 'from-emerald-100 to-emerald-50 text-emerald-700',
    rose: 'from-rose-100 to-rose-50 text-rose-700',
  };
  return (
    <div className="card-bakery p-4 transition hover:-translate-y-0.5 hover:shadow-warm">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#7C4321]/80">{title}</p>
          <p className="mt-1.5 font-display text-2xl font-extrabold text-[#31180B]">{value}</p>
          {subtitle && <p className="mt-1 text-xs font-medium text-[#7C4321]">{subtitle}</p>}
        </div>
        {Icon && (
          <div className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${accents[accent]}`}>
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#D49A24]/40 bg-[#FFFDF9] px-6 py-12 text-center">
      {Icon && (
        <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FCEFD9] text-[#F37021]">
          <Icon className="h-7 w-7" />
        </div>
      )}
      <h3 className="font-display text-lg font-bold text-[#31180B]">{title}</h3>
      {description && <p className="mt-1 max-w-md text-sm text-[#7C4321]">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ProtectedRoute({ children, roles }) {
  const { user, loading } = useAuth();
  if (loading) return <LoadingSpinner label="Verifying your session..." />;
  if (!user) return <Navigate to={`/login?role=${roles?.[0] || 'customer'}`} replace />;
  if (roles && !roles.includes(user.role)) {
    return <Navigate to={getDashboardPath(user.role)} replace />;
  }
  return children;
}
