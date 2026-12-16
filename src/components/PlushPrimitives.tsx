import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, Flag, ShieldCheck, X } from 'lucide-react';
import { usePurla } from '../context/PurlaContext';

export function PurlaWordmark({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none whitespace-nowrap shrink-0">
      <img
        src="/assets/aistudio/file_000000009da481faa2d2e6abdd2283b8_fec1df50.png"
        alt="PURLA icon"
        className="w-9 h-9 rounded-xl object-cover shadow-[0_4px_10px_rgba(50,19,35,0.35)]"
      />
      {!compact && (
        <span
          style={{ textShadow: '0 2px 4px rgba(50,19,35,0.22)' }}
          className="font-display font-extrabold tracking-tight text-xl text-[#321323] dark:text-[#F7E8DC]"
        >
          PURLA
        </span>
      )}
    </span>
  );
}

export function AvatarView({
  src,
  name,
  size = 'md',
  isOnline = false,
  verified = false,
}: {
  src?: string | null;
  name: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  isOnline?: boolean;
  verified?: boolean;
}) {
  const [imgErr, setImgErr] = useState(false);
  const dims =
    size === 'xs'
      ? 'w-7 h-7 text-xs'
      : size === 'sm'
      ? 'w-9 h-9 text-xs'
      : size === 'lg'
      ? 'w-14 h-14 text-lg'
      : size === 'xl'
      ? 'w-20 h-20 text-2xl'
      : 'w-11 h-11 text-sm';

  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  return (
    <div className="relative inline-flex shrink-0">
      <div className="plush-avatar-ring rounded-full">
        <div
          className={`${dims} rounded-full overflow-hidden bg-[#F7E8DC] dark:bg-[#2C1422] flex items-center justify-center font-display font-bold text-[#321323] dark:text-[#F7E8DC]`}
        >
          {src && !imgErr ? (
            <img
              src={src}
              alt={name}
              referrerPolicy="no-referrer"
              onError={() => setImgErr(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <span>{initials || 'P'}</span>
          )}
        </div>
      </div>
      {isOnline && (
        <span
          title="Online now"
          className="absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full bg-[#3CD070] ring-2 ring-[#F7E8DC] dark:ring-[#321323] shadow-sm"
        />
      )}
      {verified && (
        <span
          title="Verified PURLA profile"
          className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full plush-medallion flex items-center justify-center ring-2 ring-[#F7E8DC] dark:ring-[#321323]"
        >
          <ShieldCheck className="w-2.5 h-2.5" />
        </span>
      )}
    </div>
  );
}

export function PlushButton({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
}) {
  const base =
    'plush-btn inline-flex items-center justify-center gap-2 font-semibold rounded-2xl whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C94E83] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer';
  const padding = size === 'sm' ? 'px-3.5 py-1.5 text-xs min-h-[36px]' : size === 'lg' ? 'px-6 py-3 text-sm min-h-[46px]' : 'px-4 py-2 text-sm min-h-[40px]';
  const style =
    variant === 'primary'
      ? 'plush-medallion'
      : variant === 'secondary'
      ? 'plush-cushion text-[#321323] dark:text-[#F7E8DC]'
      : variant === 'danger'
      ? 'bg-gradient-to-b from-[#D94B63] to-[#B02F44] text-white shadow-[0_4px_12px_rgba(176,47,68,0.4),inset_0_1px_1px_rgba(255,255,255,0.3)]'
      : 'bg-transparent hover:bg-[#321323]/8 dark:hover:bg-[#F7E8DC]/10 text-[#623D4E] dark:text-[#E3C7D3]';

  return (
    <button className={`${base} ${padding} ${style} ${className}`} {...props}>
      {children}
    </button>
  );
}

export function QrShareModal({
  title,
  subtitle,
  shareUrl,
  onClose,
}: {
  title: string;
  subtitle: string;
  shareUrl: string;
  onClose: () => void;
}) {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    QRCode.toDataURL(shareUrl, {
      width: 240,
      margin: 2,
      color: { dark: '#321323', light: '#F7E8DC' },
    })
      .then(setQrDataUrl)
      .catch(() => {});
  }, [shareUrl]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleWebShare = async () => {
    if (navigator.share) {
      await navigator.share({ title, text: subtitle, url: shareUrl }).catch(() => {});
    } else {
      handleCopy();
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div className="plush-surface rounded-3xl max-w-sm w-full p-6 space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="font-display font-bold text-lg text-[#321323] dark:text-[#F7E8DC]">{title}</h3>
            <p className="text-xs text-[#684A58] dark:text-[#D4B7C3] mt-0.5">{subtitle}</p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close share dialog"
            className="p-2 rounded-xl hover:bg-[#321323]/6 dark:hover:bg-[#F7E8DC]/10 text-[#684A58] dark:text-[#D4B7C3]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex justify-center p-4 rounded-2xl bg-[#F7E8DC] border border-[#321323]/10">
          {qrDataUrl ? (
            <img src={qrDataUrl} alt={`QR code for ${title}`} className="w-48 h-48 rounded-xl" />
          ) : (
            <div className="w-48 h-48 flex items-center justify-center text-xs text-[#684A58]">Generating QR...</div>
          )}
        </div>

        <div className="flex items-center gap-2 p-2.5 rounded-xl plush-felt-inset">
          <input
            type="text"
            readOnly
            value={shareUrl}
            className="flex-1 bg-transparent text-xs font-mono-tabular text-[#321323] dark:text-[#F7E8DC] outline-none truncate"
          />
          <button
            onClick={handleCopy}
            className="px-3 py-1.5 rounded-xl plush-medallion plush-btn text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>

        <div className="flex justify-end gap-2">
          <PlushButton variant="secondary" onClick={onClose}>
            Done
          </PlushButton>
          <PlushButton onClick={handleWebShare}>Share Link</PlushButton>
        </div>
      </div>
    </div>
  );
}

export function ReportModal({
  targetType,
  targetId,
  targetLabel,
  onClose,
}: {
  targetType: 'user' | 'message' | 'post' | 'comment' | 'community' | 'channel' | 'story';
  targetId: string;
  targetLabel: string;
  onClose: () => void;
}) {
  const { api, showToast } = usePurla();
  const [reason, setReason] = useState<'spam' | 'harassment' | 'impersonation' | 'privacy_violation' | 'other'>('spam');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.submitReport({ targetType, targetId, reason, details });
      showToast('Report submitted to PURLA safety team');
      onClose();
    } catch (err: any) {
      showToast(err?.message || 'Failed to submit report');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <form onSubmit={handleSubmit} className="plush-surface rounded-3xl max-w-md w-full p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-[#C93B52]">
            <Flag className="w-4 h-4" />
            <h3 className="font-display font-bold text-lg text-[#321323] dark:text-[#F7E8DC]">Report {targetType}</h3>
          </div>
          <button type="button" onClick={onClose} className="p-2 rounded-xl hover:bg-[#321323]/6 dark:hover:bg-[#F7E8DC]/10">
            <X className="w-4 h-4" />
          </button>
        </div>
        <p className="text-xs text-[#684A58] dark:text-[#D4B7C3]">Reporting: {targetLabel}</p>

        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-[#321323] dark:text-[#F7E8DC]">Reason</span>
          <select
            value={reason}
            onChange={(e) => setReason(e.target.value as any)}
            className="w-full rounded-xl px-3 py-2.5 text-sm plush-felt-inset text-[#321323] dark:text-[#F7E8DC] outline-none"
          >
            <option value="spam">Spam or automated abuse</option>
            <option value="harassment">Harassment or intimidation</option>
            <option value="impersonation">Impersonation</option>
            <option value="privacy_violation">Private data exposure</option>
            <option value="other">Other safety concern</option>
          </select>
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-[#321323] dark:text-[#F7E8DC]">Additional context</span>
          <textarea
            rows={3}
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            placeholder="Share helpful details for moderators..."
            className="w-full rounded-xl px-3 py-2 text-sm plush-felt-inset text-[#321323] dark:text-[#F7E8DC] outline-none"
          />
        </label>

        <div className="flex justify-end gap-2 pt-2">
          <PlushButton type="button" variant="secondary" onClick={onClose}>
            Cancel
          </PlushButton>
          <PlushButton type="submit" variant="danger" disabled={submitting}>
            {submitting ? 'Submitting...' : 'Submit Report'}
          </PlushButton>
        </div>
      </form>
    </div>
  );
}
