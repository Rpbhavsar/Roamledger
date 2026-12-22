import React, { useEffect, useId } from 'react';
import {
  AlertCircle,
  BriefcaseBusiness,
  Bus,
  CheckCircle2,
  CircleDollarSign,
  Clapperboard,
  Gift,
  GraduationCap,
  HeartPulse,
  Hotel,
  House,
  Info,
  Laptop,
  Package,
  Plane,
  Receipt,
  Repeat,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  ShoppingBasket,
  Utensils,
  Wifi,
  X,
  Zap,
} from 'lucide-react';
import { AVATAR_COLORS, getInitials } from '../../utils/constants';

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  type = 'button',
  ...props
}) {
  const base =
    'inline-flex items-center justify-center gap-2 font-semibold rounded-full transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-pine/40 disabled:opacity-50 disabled:pointer-events-none select-none active:translate-y-px';

  const variants = {
    primary:
      'bg-pine text-ink hover:bg-pine-dark hover:-translate-y-px shadow-sm shadow-pine/20',
    terra: 'bg-terra text-white hover:bg-terra-dark shadow-sm shadow-terra/15',
    secondary:
      'bg-white text-ink border border-line hover:bg-canvas hover:border-line-strong hover:-translate-y-px',
    ghost: 'text-ink-muted hover:text-ink hover:bg-surface-alt',
    danger: 'bg-danger text-white hover:bg-[#A22D2D] shadow-sm',
    dangerSoft: 'bg-danger-soft text-danger hover:bg-[#F9DADA]',
  };

  const sizes = {
    sm: 'text-xs px-3 py-1.5',
    md: 'text-sm px-4 py-2.5',
    lg: 'text-sm px-5 py-3',
    icon: 'p-2',
  };

  return (
    <button
      type={type}
      className={`${base} ${variants[variant] || variants.primary} ${sizes[size] || sizes.md} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function Input({ label, error, hint, className = '', id, ...props }) {
  const generatedId = useId();
  const inputId = id || generatedId;
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={inputId} className="block text-xs font-semibold text-ink tracking-wide">
          {label}
        </label>
      )}
      <input
        id={inputId}
        className={`w-full min-h-11 rounded-xl border bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-soft transition-all focus:outline-none focus:ring-2 focus:ring-pine/25 focus:border-pine ${
          error ? 'border-danger' : 'border-line hover:border-line-strong'
        } ${className}`}
        {...props}
      />
      {error ? (
        <p className="text-xs text-danger font-medium">{error}</p>
      ) : hint ? (
        <p className="text-xs text-ink-soft">{hint}</p>
      ) : null}
    </div>
  );
}

export function Select({ label, error, children, className = '', id, ...props }) {
  const generatedId = useId();
  const selectId = id || generatedId;
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={selectId} className="block text-xs font-semibold text-ink tracking-wide">
          {label}
        </label>
      )}
      <select
        id={selectId}
        className={`w-full min-h-11 rounded-xl border bg-white px-3.5 py-2.5 text-sm text-ink transition-all focus:outline-none focus:ring-2 focus:ring-pine/25 focus:border-pine ${
          error ? 'border-danger' : 'border-line hover:border-line-strong'
        } ${className}`}
        {...props}
      >
        {children}
      </select>
      {error && <p className="text-xs text-danger font-medium">{error}</p>}
    </div>
  );
}

export function Badge({ children, bg = '#F1EFE9', color = '#5C6470', className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold tracking-wide whitespace-nowrap ${className}`}
      style={{ backgroundColor: bg, color }}
    >
      {children}
    </span>
  );
}

export function Avatar({ name, colorId = 'pine', size = 'md', className = '' }) {
  const palette = AVATAR_COLORS.find((c) => c.id === colorId) || AVATAR_COLORS[0];
  const sizes = {
    xs: 'w-6 h-6 text-[10px]',
    sm: 'w-8 h-8 text-xs',
    md: 'w-10 h-10 text-sm',
    lg: 'w-12 h-12 text-base',
    xl: 'w-16 h-16 text-xl',
  };
  return (
    <div
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-bold select-none ${sizes[size] || sizes.md} ${className}`}
      style={{ backgroundColor: palette.bg, color: palette.text }}
      title={name}
    >
      {getInitials(name)}
    </div>
  );
}

export function Card({ children, className = '', padding = 'p-5' }) {
  return (
    <div
      className={`bg-white border border-line/90 rounded-[28px] shadow-[0_12px_45px_rgba(23,23,19,0.055)] transition-all duration-300 hover:shadow-[0_18px_55px_rgba(23,23,19,0.075)] ${padding} ${className}`}
    >
      {children}
    </div>
  );
}

export function PageIntro({ eyebrow, title, description, actions, className = '' }) {
  return (
    <div
      className={`flex flex-col lg:flex-row lg:items-end justify-between gap-5 ${className}`}
    >
      <div className="max-w-2xl">
        {eyebrow && (
          <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-pine mb-2">
            {eyebrow}
          </div>
        )}
        <h2 className="editorial-display text-4xl sm:text-5xl leading-[0.95] font-extrabold text-ink">
          {title}
        </h2>
        {description && (
          <p className="text-sm sm:text-[15px] text-ink-muted mt-2 leading-relaxed">
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
    </div>
  );
}

export function MetricCard({
  label,
  value,
  detail,
  icon: Icon,
  tone = 'emerald',
  padding = 'p-5',
  className = '',
}) {
  const tones = {
    emerald: {
      icon: 'bg-pine-soft text-pine',
      dot: 'bg-pine',
    },
    blue: {
      icon: 'bg-cobalt-soft text-cobalt',
      dot: 'bg-cobalt',
    },
    terra: {
      icon: 'bg-terra-soft text-terra',
      dot: 'bg-terra',
    },
    plum: {
      icon: 'bg-[#F4ECF6] text-[#6E3B7B]',
      dot: 'bg-[#6E3B7B]',
    },
    slate: {
      icon: 'bg-surface-alt text-[#2C3A47]',
      dot: 'bg-[#2C3A47]',
    },
  };
  const selectedTone = tones[tone] || tones.emerald;

  return (
    <Card
      padding={padding}
      className={`group transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_36px_rgba(20,24,31,0.08)] ${className}`}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="text-xs font-semibold text-ink-muted tracking-wide">{label}</div>
          <div className="text-[28px] leading-none font-extrabold font-mono tracking-tight text-ink mt-3 tabular-nums">
            {value}
          </div>
          {detail && (
            <div className="flex items-center gap-1.5 text-[11px] text-ink-soft mt-2.5">
              <span className={`w-1.5 h-1.5 rounded-full ${selectedTone.dot}`} />
              {detail}
            </div>
          )}
        </div>
        {Icon && (
          <div
            className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105 ${selectedTone.icon}`}
          >
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>
    </Card>
  );
}

export function SectionHeader({ title, description, action, className = '' }) {
  return (
    <div className={`flex items-start justify-between gap-4 ${className}`}>
      <div>
        <h3 className="text-base font-extrabold tracking-tight text-ink">{title}</h3>
        {description && (
          <p className="text-xs text-ink-soft mt-1 leading-relaxed">{description}</p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

const CATEGORY_ICON_MAP = {
  dining: Utensils,
  shopping: ShoppingBag,
  transport: Bus,
  health: HeartPulse,
  entertainment: Clapperboard,
  education: GraduationCap,
  gifts: Gift,
  travel: Plane,
  accommodation: Hotel,
  healthcare: HeartPulse,
  bills: Receipt,
  rent: House,
  groceries: ShoppingBasket,
  utilities: Zap,
  subscriptions: Repeat,
  internet: Wifi,
  household: Package,
  insurance: ShieldCheck,
  salary: BriefcaseBusiness,
  freelance: Laptop,
  refund: RotateCcw,
  gift_in: Gift,
};

export function CategoryIcon({ category, color = '#0F6E56', size = 'md' }) {
  const Icon = CATEGORY_ICON_MAP[category] || CircleDollarSign;
  const sizes = {
    sm: 'w-7 h-7',
    md: 'w-9 h-9',
    lg: 'w-11 h-11',
  };
  const iconSizes = {
    sm: 'w-3.5 h-3.5',
    md: 'w-4 h-4',
    lg: 'w-5 h-5',
  };
  return (
    <div
      className={`inline-flex shrink-0 items-center justify-center rounded-xl ${sizes[size] || sizes.md}`}
      style={{ backgroundColor: `${color}16`, color }}
    >
      <Icon className={iconSizes[size] || iconSizes.md} />
    </div>
  );
}

export function Skeleton({ className = '' }) {
  return (
    <div
      className={`animate-pulse rounded-xl bg-[#EAE7DF] ${className}`}
      aria-hidden="true"
    />
  );
}

export function ProgressBar({ value = 0, max = 100, color = '#0F6E56', height = 'h-2', autoAlert = false }) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  let fillColor = color;
  if (autoAlert && max > 0) {
    const ratio = value / max;
    if (ratio > 1) fillColor = '#C23B3B';
    else if (ratio >= 0.8) fillColor = '#B87216';
  }
  return (
    <div className={`w-full rounded-full bg-surface-alt overflow-hidden ${height}`}>
      <div
        className="h-full rounded-full transition-all duration-300 ease-out"
        style={{ width: `${pct}%`, backgroundColor: fillColor }}
      />
    </div>
  );
}

export function Modal({ open, onClose, title, subtitle, children, maxWidth = 'max-w-lg' }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/55 backdrop-blur-sm animate-fade"
      onClick={onClose}
    >
      <div
        className={`relative w-full ${maxWidth} max-h-[90vh] flex flex-col bg-white border border-line rounded-3xl shadow-[0_24px_80px_rgba(20,24,31,0.24)] animate-modal`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-line">
          <div>
            <h2 className="text-lg font-bold text-ink leading-tight">{title}</h2>
            {subtitle && <p className="text-xs text-ink-muted mt-0.5">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-ink-soft hover:text-ink hover:bg-surface-alt transition-colors"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="overflow-y-auto px-6 py-5">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = 'Confirm',
  variant = 'danger',
}) {
  return (
    <Modal open={open} onClose={onClose} title={title} maxWidth="max-w-sm">
      <p className="text-sm text-ink-muted leading-relaxed">{message}</p>
      <div className="flex items-center justify-end gap-2.5 mt-6">
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button
          variant={variant}
          onClick={() => {
            onConfirm?.();
            onClose?.();
          }}
        >
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-6 border border-dashed border-line-strong rounded-2xl bg-canvas/60">
      {Icon && (
        <div className="w-12 h-12 rounded-2xl bg-white border border-line flex items-center justify-center text-ink-muted mb-4 shadow-xs">
          <Icon className="w-6 h-6" />
        </div>
      )}
      <h3 className="text-base font-bold text-ink">{title}</h3>
      {description && <p className="text-sm text-ink-muted mt-1 max-w-sm">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ToastContainer({ toasts, onDismiss }) {
  if (!toasts || toasts.length === 0) return null;
  return (
    <div className="fixed bottom-5 right-5 z-[60] flex flex-col gap-2 max-w-xs w-full pointer-events-none">
      {toasts.map((t) => {
        const Icon =
          t.type === 'error' ? AlertCircle : t.type === 'info' ? Info : CheckCircle2;
        const accent =
          t.type === 'error'
            ? 'border-danger/30 bg-danger-soft text-[#8E2626]'
            : t.type === 'info'
              ? 'border-cobalt/30 bg-cobalt-soft text-[#1D4489]'
              : 'border-pine/30 bg-pine-soft text-pine-dark';
        return (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-center gap-2.5 px-4 py-3 rounded-xl border shadow-lg text-sm font-medium animate-slide-up ${accent}`}
          >
            <Icon className="w-4 h-4 shrink-0" />
            <span className="flex-1">{t.message}</span>
            <button
              onClick={() => onDismiss(t.id)}
              className="opacity-60 hover:opacity-100 transition-opacity"
              aria-label="Dismiss notification"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
