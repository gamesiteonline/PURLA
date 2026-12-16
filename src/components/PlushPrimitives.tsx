import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, Flag, ShieldCheck, X } from 'lucide-react';
import { usePurla } from '../context/PurlaContext';
import {
  PlushButton,
  PlushDialog,
  PlushIconButton,
  PlushSelect,
  PlushTextArea,
} from './plush/PlushControls';

export * from './plush/PlushControls';
export * from './plush/PlushEmojiSystem';

export function PurlaWordmark({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none whitespace-nowrap shrink-0">
      <img
        src="/assets/aistudio/file_000000009da481faa2d2e6abdd2283b8_fec1df50.png"
        alt="PURLA icon"
        className="w-9 h-9 rounded-xl object-cover shadow-[0_4px_10px_rgba(50,19,35,0.35)] ring-1 ring-white/25"
      />
      {!compact && (
        <span
          style={{ textShadow: '0 2px 6px rgba(50,19,35,0.28)' }}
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
  embroidered = false,
}: {
  src?: string | null;
  name: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  isOnline?: boolean;
  verified?: boolean;
  embroidered?: boolean;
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
            ? 'w-24 h-24 text-3xl'
            : 'w-11 h-11 text-sm';

  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  return (
    <div className="relative inline-flex shrink-0">
      <div
        className={`rounded-full ${
          embroidered ? 'plush-mat-embroidery p-[3.5px]' : 'plush-avatar-ring'
        }`}
      >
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
          className="absolute -top-0.5 -right-0.5 w-4.5 h-4.5 rounded-full plush-medallion flex items-center justify-center ring-2 ring-[#F7E8DC] dark:ring-[#321323]"
        >
          <ShieldCheck className="w-2.5 h-2.5" />
        </span>
      )}
    </div>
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
    <PlushDialog open onClose={onClose} title={title} subtitle={subtitle} material="velvet">
      <div className="flex justify-center p-4 rounded-2xl bg-[#F7E8DC] border border-[#321323]/12 shadow-inner">
        {qrDataUrl ? (
          <img src={qrDataUrl} alt={`QR code for ${title}`} className="w-48 h-48 rounded-xl" />
        ) : (
          <div className="w-48 h-48 flex items-center justify-center text-xs text-[#684A58]">Generating QR...</div>
        )}
      </div>

      <div className="flex items-center gap-2 p-2.5 rounded-2xl plush-felt-inset">
        <input
          type="text"
          readOnly
          value={shareUrl}
          className="flex-1 bg-transparent text-xs font-mono-tabular text-[#321323] dark:text-[#F7E8DC] outline-none truncate"
        />
        <PlushButton type="button" size="sm" variant="primary" onClick={handleCopy}>
          {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          {copied ? 'Copied' : 'Copy'}
        </PlushButton>
      </div>

      <div className="flex justify-end gap-2">
        <PlushButton type="button" variant="secondary" onClick={onClose}>
          Done
        </PlushButton>
        <PlushButton type="button" variant="champagne" onClick={handleWebShare}>
          Share Link
        </PlushButton>
      </div>
    </PlushDialog>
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
    <div className="fixed inset-0 z-50 bg-[#14050D]/65 backdrop-blur-md flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <form onSubmit={handleSubmit} className="plush-animate-pop plush-panel rounded-3xl max-w-md w-full p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-[#E54D67]">
            <Flag className="w-4 h-4" />
            <h3 className="font-display font-bold text-lg text-[#321323] dark:text-[#F7E8DC]">Report {targetType}</h3>
          </div>
          <PlushIconButton type="button" size="sm" variant="velvet" onClick={onClose} aria-label="Close report">
            <X className="w-4 h-4" />
          </PlushIconButton>
        </div>
        <p className="text-xs text-[#684A58] dark:text-[#D4B7C3]">Reporting: {targetLabel}</p>

        <PlushSelect
          label="Reason"
          value={reason}
          onChange={(val) => setReason(val)}
          options={[
            { value: 'spam', label: 'Spam or automated abuse' },
            { value: 'harassment', label: 'Harassment or intimidation' },
            { value: 'impersonation', label: 'Impersonation' },
            { value: 'privacy_violation', label: 'Private data exposure' },
            { value: 'other', label: 'Other safety concern' },
          ]}
        />

        <PlushTextArea
          label="Additional context"
          rows={3}
          value={details}
          onChange={(e) => setDetails(e.target.value)}
          placeholder="Share helpful details for moderators..."
        />

        <div className="flex justify-end gap-2 pt-2">
          <PlushButton type="button" variant="secondary" onClick={onClose}>
            Cancel
          </PlushButton>
          <PlushButton type="submit" variant="danger" loading={submitting}>
            Submit Report
          </PlushButton>
        </div>
      </form>
    </div>
  );
}
