import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Loader2, Pause, Play, Search, Volume2, VolumeX, X } from 'lucide-react';

export type PlushMaterialVariant = 'fur' | 'velvet' | 'quilted' | 'satin' | 'embroidery';

/* -------------------------------------------------------------------------- */
/*  PlushButton & PlushIconButton                                             */
/* -------------------------------------------------------------------------- */
export interface PlushButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'velvet' | 'champagne' | 'danger' | 'ghost' | 'fab';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
}

export function PlushButton({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  className = '',
  children,
  ...props
}: PlushButtonProps) {
  const isDisabled = disabled || loading;

  const base =
    'plush-btn inline-flex items-center justify-center gap-2 font-semibold whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F18BA7] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer select-none';

  const sizing =
    variant === 'fab'
      ? 'w-13 h-13 rounded-full p-0'
      : size === 'sm'
        ? 'px-3.5 py-1.5 text-xs min-h-[36px] rounded-2xl'
        : size === 'lg'
          ? 'px-6 py-3 text-sm min-h-[48px] rounded-[20px]'
          : 'px-4 py-2 text-sm min-h-[42px] rounded-2xl';

  const appearance =
    variant === 'primary' || variant === 'fab'
      ? 'plush-medallion'
      : variant === 'velvet'
        ? 'plush-mat-secondary-velvet'
        : variant === 'champagne'
          ? 'plush-mat-satin'
          : variant === 'secondary'
            ? 'plush-cushion text-[#321323] dark:text-[#F7E8DC]'
            : variant === 'danger'
              ? 'bg-gradient-to-b from-[#E54D67] via-[#C93B52] to-[#982336] text-white border border-white/25 shadow-[0_8px_18px_-4px_rgba(176,47,68,0.55),inset_0_2px_2px_rgba(255,225,232,0.45),inset_0_-3px_5px_rgba(40,6,14,0.45)]'
              : 'bg-transparent hover:bg-[#321323]/10 dark:hover:bg-[#F7E8DC]/12 text-[#623D4E] dark:text-[#E3C7D3]';

  return (
    <button disabled={isDisabled} className={`${base} ${sizing} ${appearance} ${className}`} {...props}>
      {loading && <Loader2 className="w-4 h-4 animate-spin shrink-0" />}
      {children}
    </button>
  );
}

export function PlushIconButton({
  variant = 'velvet',
  size = 'md',
  active = false,
  className = '',
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'fur' | 'velvet' | 'champagne' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  active?: boolean;
}) {
  const dims = size === 'sm' ? 'w-9 h-9' : size === 'lg' ? 'w-14 h-14' : 'w-11 h-11';
  const style = active
    ? 'plush-medallion'
    : variant === 'fur'
      ? 'plush-medallion'
      : variant === 'champagne'
        ? 'plush-mat-satin'
        : variant === 'danger'
          ? 'bg-gradient-to-b from-[#E54D67] to-[#9E2438] text-white border border-white/30 shadow-[0_8px_18px_rgba(176,47,68,0.52),inset_0_2px_2px_rgba(255,255,255,0.4)]'
          : variant === 'ghost'
            ? 'bg-transparent hover:bg-[#321323]/10 dark:hover:bg-[#F7E8DC]/12 text-[#623D4E] dark:text-[#E3C7D3]'
            : 'plush-cushion text-[#321323] dark:text-[#F7E8DC]';

  return (
    <button
      className={`plush-btn rounded-full inline-flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F18BA7] ${dims} ${style} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

/* -------------------------------------------------------------------------- */
/*  PlushToggle, PlushCheckbox, PlushRadio, PlushSlider, SegmentedControl     */
/* -------------------------------------------------------------------------- */
export function PlushToggle({
  checked,
  onChange,
  disabled = false,
  label,
  description,
  className = '',
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
  label?: string;
  description?: string;
  className?: string;
}) {
  const track = (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label || 'Toggle switch'}
      disabled={disabled}
      onClick={() => !disabled && onChange(!checked)}
      className={`relative inline-flex items-center w-14 h-8 rounded-full p-1 transition-all duration-200 cursor-pointer shrink-0 disabled:opacity-45 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F18BA7] ${
        checked
          ? 'plush-medallion'
          : 'plush-felt-inset'
      }`}
    >
      <span
        className={`w-6 h-6 rounded-full transition-transform duration-200 ease-[cubic-bezier(0.34,1.56,0.64,1)] shadow-[0_3px_8px_rgba(18,4,11,0.5),inset_0_1.5px_2px_rgba(255,255,255,0.95)] ${
          checked
            ? 'translate-x-6 bg-gradient-to-b from-[#FFF9F5] to-[#F3DCCE]'
            : 'translate-x-0 bg-gradient-to-b from-[#B994A6] to-[#7D4B63]'
        }`}
      />
    </button>
  );

  if (!label) return track;

  return (
    <div
      onClick={() => !disabled && onChange(!checked)}
      className={`flex items-center justify-between gap-4 cursor-pointer select-none ${disabled ? 'opacity-50 cursor-not-allowed' : ''} ${className}`}
    >
      <div className="min-w-0">
        <span className="text-sm font-medium block text-[#321323] dark:text-[#F7E8DC]">{label}</span>
        {description && <span className="text-xs text-[#886173] dark:text-[#B994A6] block">{description}</span>}
      </div>
      <div onClick={(e) => e.stopPropagation()}>{track}</div>
    </div>
  );
}

export function PlushCheckbox({
  checked,
  onChange,
  disabled = false,
  label,
  subtitle,
  className = '',
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
  label?: React.ReactNode;
  subtitle?: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => !disabled && onChange(!checked)}
      className={`group flex items-center gap-3 text-left cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F18BA7] rounded-2xl ${className}`}
    >
      <span
        className={`w-6 h-6 rounded-[10px] flex items-center justify-center shrink-0 transition-all duration-150 ${
          checked
            ? 'plush-medallion scale-100'
            : 'plush-felt-inset group-hover:border-[#C94E83]/50'
        }`}
      >
        <Check
          className={`w-3.5 h-3.5 text-white transition-transform duration-150 ${
            checked ? 'scale-100 opacity-100' : 'scale-50 opacity-0'
          }`}
          strokeWidth={3}
        />
      </span>
      {label !== undefined && (
        <span className="min-w-0 flex-1">
          <span className="text-sm font-medium text-[#321323] dark:text-[#F7E8DC] block">{label}</span>
          {subtitle && <span className="text-xs text-[#886173] dark:text-[#B994A6] block">{subtitle}</span>}
        </span>
      )}
    </button>
  );
}

export function PlushRadio({
  selected,
  onSelect,
  label,
  description,
  disabled = false,
  className = '',
}: {
  selected: boolean;
  onSelect: () => void;
  label: string;
  description?: string;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      disabled={disabled}
      onClick={() => !disabled && onSelect()}
      className={`flex items-center gap-3 text-left cursor-pointer disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F18BA7] rounded-2xl ${className}`}
    >
      <span
        className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 transition-all ${
          selected ? 'plush-medallion' : 'plush-felt-inset'
        }`}
      >
        <span
          className={`w-2.5 h-2.5 rounded-full bg-[#FFF9F5] shadow-sm transition-transform duration-150 ${
            selected ? 'scale-100' : 'scale-0'
          }`}
        />
      </span>
      <span className="min-w-0">
        <span className="text-sm font-medium block text-[#321323] dark:text-[#F7E8DC]">{label}</span>
        {description && <span className="text-xs text-[#886173] dark:text-[#B994A6] block">{description}</span>}
      </span>
    </button>
  );
}

export function PlushSlider({
  value,
  min = 0,
  max = 100,
  step = 1,
  onChange,
  label,
  valueLabel,
  className = '',
}: {
  value: number;
  min?: number;
  max?: number;
  step?: number;
  onChange: (val: number) => void;
  label?: string;
  valueLabel?: string;
  className?: string;
}) {
  const pct = Math.max(0, Math.min(100, ((value - min) / Math.max(1, max - min)) * 100));
  return (
    <div className={`space-y-1.5 ${className}`}>
      {(label || valueLabel) && (
        <div className="flex items-center justify-between text-xs">
          {label && <span className="font-medium text-[#623D4E] dark:text-[#E3C7D3]">{label}</span>}
          {valueLabel && <span className="font-mono-tabular font-semibold text-[#C94E83]">{valueLabel}</span>}
        </div>
      )}
      <div className="relative h-7 flex items-center select-none">
        <div className="w-full h-3 rounded-full plush-felt-inset overflow-hidden">
          <div
            className="h-full rounded-full plush-medallion transition-all duration-100"
            style={{ width: `${pct}%` }}
          />
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-6 h-6 rounded-full plush-mat-satin border-2 border-[#C94E83] shadow-lg"
          style={{ left: `${pct}%` }}
        />
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          aria-label={label || 'Slider'}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
        />
      </div>
    </div>
  );
}

export function PlushSegmentedControl<T extends string>({
  options,
  value,
  onChange,
  className = '',
}: {
  options: Array<{ id: T; label: string; icon?: React.ReactNode }>;
  value: T;
  onChange: (val: T) => void;
  className?: string;
}) {
  return (
    <div className={`inline-flex items-center gap-1 p-1.5 rounded-2xl plush-felt-inset ${className}`}>
      {options.map((opt) => {
        const active = value === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => onChange(opt.id)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 plush-btn cursor-pointer ${
              active
                ? 'plush-medallion'
                : 'text-[#623D4E] dark:text-[#E3C7D3] hover:text-[#321323] dark:hover:text-[#F7E8DC]'
            }`}
          >
            {opt.icon}
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  PlushSelect & PlushDropdown                                               */
/* -------------------------------------------------------------------------- */
export function PlushSelect<T extends string>({
  value,
  options,
  onChange,
  label,
  className = '',
}: {
  value: T;
  options: Array<{ value: T; label: string; description?: string }>;
  onChange: (val: T) => void;
  label?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const selected = options.find((o) => o.value === value) || options[0];

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      {label && <span className="text-xs font-medium text-[#623D4E] dark:text-[#E3C7D3] block mb-1">{label}</span>}
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="w-full px-3.5 py-2.5 rounded-2xl plush-cushion flex items-center justify-between gap-2 text-sm font-medium text-[#321323] dark:text-[#F7E8DC] cursor-pointer plush-btn"
      >
        <span className="truncate capitalize">{selected?.label}</span>
        <ChevronDown className={`w-4 h-4 text-[#C94E83] transition-transform duration-150 shrink-0 ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div
          role="listbox"
          className="plush-animate-pop absolute z-40 mt-1.5 w-full min-w-[180px] rounded-2xl plush-panel p-1.5 space-y-1 shadow-2xl max-h-60 overflow-y-auto"
        >
          {options.map((opt) => {
            const active = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`w-full px-3 py-2 rounded-xl text-left text-xs font-semibold flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                  active
                    ? 'plush-medallion'
                    : 'text-[#321323] dark:text-[#F7E8DC] hover:bg-[#321323]/10 dark:hover:bg-[#F7E8DC]/10'
                }`}
              >
                <span className="capitalize truncate">{opt.label}</span>
                {active && <Check className="w-3.5 h-3.5 shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export const PlushDropdown = PlushSelect;

/* -------------------------------------------------------------------------- */
/*  PlushSearchField, PlushTextField, PlushTextArea                           */
/* -------------------------------------------------------------------------- */
export function PlushSearchField({
  value,
  onChange,
  placeholder = 'Search...',
  className = '',
  rightAction,
}: {
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  className?: string;
  rightAction?: React.ReactNode;
}) {
  return (
    <div className={`flex items-center gap-2 px-3.5 py-2 rounded-full plush-felt-inset ${className}`}>
      <Search className="w-4 h-4 text-[#DF6698] shrink-0" />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="flex-1 bg-transparent text-sm text-[#321323] dark:text-[#F7E8DC] placeholder:text-[#886173] dark:placeholder:text-[#B994A6] outline-none min-w-0"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          className="p-1 rounded-full hover:bg-black/15 text-[#886173] dark:text-[#E3C7D3] cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
      {rightAction}
    </div>
  );
}

export function PlushTextField({
  label,
  error,
  className = '',
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { label?: string; error?: string }) {
  return (
    <label className="block space-y-1.5">
      {label && <span className="text-xs font-medium text-[#623D4E] dark:text-[#E3C7D3] block">{label}</span>}
      <input
        className={`w-full rounded-2xl px-3.5 py-2.5 text-sm plush-felt-inset text-[#321323] dark:text-[#F7E8DC] placeholder:text-[#886173] dark:placeholder:text-[#B994A6] outline-none focus:ring-2 focus:ring-[#DF6698]/60 ${className}`}
        {...props}
      />
      {error && <span className="text-xs text-[#E54D67] block">{error}</span>}
    </label>
  );
}

export function PlushTextArea({
  label,
  className = '',
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { label?: string }) {
  return (
    <label className="block space-y-1.5">
      {label && <span className="text-xs font-medium text-[#623D4E] dark:text-[#E3C7D3] block">{label}</span>}
      <textarea
        className={`w-full rounded-2xl px-3.5 py-2.5 text-sm plush-felt-inset text-[#321323] dark:text-[#F7E8DC] placeholder:text-[#886173] dark:placeholder:text-[#B994A6] outline-none focus:ring-2 focus:ring-[#DF6698]/60 ${className}`}
        {...props}
      />
    </label>
  );
}

/* -------------------------------------------------------------------------- */
/*  PlushCard, PlushDialog, PlushBottomSheet, PlushTooltip, Badges, Progress   */
/* -------------------------------------------------------------------------- */
export function PlushCard({
  material = 'velvet',
  className = '',
  children,
}: {
  material?: PlushMaterialVariant;
  className?: string;
  children: React.ReactNode;
}) {
  const matClass =
    material === 'fur'
      ? 'plush-mat-fur'
      : material === 'quilted'
        ? 'plush-stitch'
        : material === 'satin'
          ? 'plush-mat-satin'
          : material === 'embroidery'
            ? 'plush-mat-embroidery'
            : 'plush-surface';

  return <div className={`rounded-3xl ${matClass} ${className}`}>{children}</div>;
}

export function PlushDialog({
  open,
  onClose,
  title,
  subtitle,
  material = 'satin',
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  material?: 'satin' | 'velvet';
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 bg-[#14050D]/65 backdrop-blur-md flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`plush-animate-pop rounded-3xl max-w-md w-full p-6 space-y-4 ${
          material === 'satin' ? 'plush-mat-satin text-[#321323]' : 'plush-panel text-[#321323] dark:text-[#F7E8DC]'
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="font-display font-bold text-lg">{title}</h3>
            {subtitle && <p className="text-xs opacity-75 mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="p-2 rounded-full hover:bg-black/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function PlushBottomSheet({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 bg-[#14050D]/65 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="plush-animate-pop w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl plush-panel p-5 space-y-4 max-h-[85vh] overflow-y-auto">
        <div className="w-12 h-1.5 rounded-full bg-[#B994A6]/40 mx-auto sm:hidden" />
        <div className="flex items-center justify-between">
          <h3 className="font-display font-bold text-base">{title}</h3>
          <PlushIconButton size="sm" variant="velvet" onClick={onClose} aria-label="Close sheet">
            <X className="w-4 h-4" />
          </PlushIconButton>
        </div>
        {children}
      </div>
    </div>
  );
}

export function PlushTooltip({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <span className="relative group inline-flex">
      {children}
      <span
        role="tooltip"
        className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 absolute -top-9 left-1/2 -translate-x-1/2 px-2.5 py-1 rounded-xl plush-panel text-[11px] font-medium whitespace-nowrap z-50 shadow-lg"
      >
        {label}
      </span>
    </span>
  );
}

export function PlushBadge({
  children,
  tone = 'fur',
  className = '',
}: {
  children: React.ReactNode;
  tone?: 'fur' | 'satin' | 'velvet';
  className?: string;
}) {
  const style =
    tone === 'satin'
      ? 'plush-mat-satin'
      : tone === 'velvet'
        ? 'plush-cushion text-[#321323] dark:text-[#F7E8DC]'
        : 'plush-medallion';
  return (
    <span
      className={`inline-flex items-center justify-center min-w-[22px] h-[22px] px-2 rounded-full text-[11px] font-mono-tabular font-bold ${style} ${className}`}
    >
      {children}
    </span>
  );
}

export function PlushProgress({
  value,
  label,
  className = '',
}: {
  value: number;
  label?: string;
  className?: string;
}) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div className={`space-y-1.5 ${className}`}>
      {label && (
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-[#623D4E] dark:text-[#E3C7D3]">{label}</span>
          <span className="font-mono-tabular font-semibold">{Math.round(clamped)}%</span>
        </div>
      )}
      <div className="h-3 rounded-full plush-felt-inset overflow-hidden p-0.5">
        <div
          className="h-full rounded-full plush-medallion transition-all duration-300"
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}

export function PlushLoader({ label = 'Loading...' }: { label?: string }) {
  return (
    <div className="inline-flex items-center gap-3 px-4 py-2.5 rounded-2xl plush-cushion">
      <div className="w-6 h-6 rounded-full border-[3px] border-[#C94E83]/25 border-t-[#DF6698] animate-spin" />
      <span className="text-xs font-medium text-[#623D4E] dark:text-[#E3C7D3]">{label}</span>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  PlushAudioPlayer / PlushMediaControls (Custom voice & audio controls)     */
/* -------------------------------------------------------------------------- */
export function PlushMediaControls({
  src,
  title,
  durationSeconds,
  compact = false,
  inverted = false,
}: {
  src: string;
  title: string;
  durationSeconds?: number | null;
  compact?: boolean;
  inverted?: boolean;
}) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(durationSeconds || 0);

  const togglePlay = () => {
    const el = audioRef.current;
    if (!el) return;
    if (playing) {
      el.pause();
    } else {
      el.play().catch(() => {});
    }
  };

  const formatTime = (sec: number) => {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${m}:${String(rem).padStart(2, '0')}`;
  };

  const bars = [38, 65, 52, 88, 72, 95, 60, 82, 48, 76, 90, 58, 42, 70, 84, 52];

  return (
    <div
      className={`rounded-2xl px-3 py-2 flex items-center gap-3 ${
        inverted ? 'bg-black/22 border border-white/15' : 'plush-felt-inset'
      } ${compact ? 'min-w-[210px]' : 'min-w-[240px]'}`}
    >
      <audio
        ref={audioRef}
        src={src}
        muted={muted}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => {
          setPlaying(false);
          setProgress(0);
        }}
        onLoadedMetadata={(e) => {
          if (e.currentTarget.duration && isFinite(e.currentTarget.duration)) {
            setDuration(e.currentTarget.duration);
          }
        }}
        onTimeUpdate={(e) => {
          const d = e.currentTarget.duration || duration || 1;
          setProgress(Math.min(100, (e.currentTarget.currentTime / d) * 100));
        }}
      />

      <button
        type="button"
        onClick={togglePlay}
        aria-label={playing ? `Pause ${title}` : `Play ${title}`}
        className="w-9 h-9 rounded-full plush-mat-satin flex items-center justify-center shrink-0 cursor-pointer plush-btn"
      >
        {playing ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
      </button>

      <div className="flex-1 min-w-0 space-y-1">
        <div className="flex items-end gap-[3px] h-5" aria-hidden="true">
          {bars.map((h, i) => {
            const filled = (i / bars.length) * 100 <= progress;
            return (
              <span
                key={i}
                className={`flex-1 rounded-full transition-colors ${
                  playing ? 'plush-wave-bar' : ''
                } ${
                  filled
                    ? 'bg-[#F7E8DC]'
                    : inverted
                      ? 'bg-white/35'
                      : 'bg-[#A95778]/45'
                }`}
                style={{
                  height: `${h}%`,
                  animationDelay: `${i * 45}ms`,
                }}
              />
            );
          })}
        </div>
        <div className="flex items-center justify-between text-[10px] font-mono-tabular opacity-85">
          <span className="truncate max-w-[110px]">{title}</span>
          <span>{formatTime(duration)}</span>
        </div>
      </div>

      <button
        type="button"
        onClick={() => setMuted((m) => !m)}
        aria-label={muted ? 'Unmute audio' : 'Mute audio'}
        className="p-1.5 rounded-full hover:bg-black/15 cursor-pointer shrink-0 opacity-85"
      >
        {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
      </button>
    </div>
  );
}
