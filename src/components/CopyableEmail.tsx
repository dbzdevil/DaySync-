import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy, Mail } from 'lucide-react';
import { copyTextToClipboard } from '../utils/clipboard';

interface CopyableEmailProps {
  email: string;
  showMailIcon?: boolean;
  onCopied?: (email: string) => void;
  className?: string;
  maxWidthClass?: string;
  iconClassName?: string;
}

export const CopyableEmail: React.FC<CopyableEmailProps> = ({
  email,
  showMailIcon = false,
  onCopied,
  className = '',
  maxWidthClass = 'max-w-[200px]',
  iconClassName = 'text-slate-500',
}) => {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleCopy = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    const ok = await copyTextToClipboard(email);
    if (!ok) return;

    setCopied(true);
    onCopied?.(email);
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      setCopied(false);
    }, 1800);
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={copied ? `Copied ${email}` : `Copy email ${email}`}
      title={copied ? 'Copied!' : 'Click to copy email'}
      data-testid="copyable-email"
      data-copied={copied ? 'true' : 'false'}
      className={`group/email inline-grid align-middle rounded-md px-1 -mx-1 py-0.5 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#7279FF] ${
        copied
          ? 'text-emerald-300 bg-emerald-500/12'
          : 'hover:text-white hover:bg-white/[0.08]'
      } ${maxWidthClass} ${className}`}
    >
      {/* Layout-locking layer: always reserves the exact email width so clicking never squeezes neighbors */}
      <span
        aria-hidden={copied}
        className={`col-start-1 row-start-1 inline-flex items-center gap-1 min-w-0 transition-opacity duration-150 ${
          copied ? 'opacity-0 invisible pointer-events-none' : 'opacity-100'
        }`}
      >
        {showMailIcon && (
          <Mail
            className={`w-3 h-3 shrink-0 transition-colors group-hover/email:text-sky-300 ${iconClassName}`}
            aria-hidden="true"
          />
        )}
        <span className="truncate">{email}</span>
        <Copy
          className="w-2.5 h-2.5 shrink-0 opacity-0 group-hover/email:opacity-85 group-focus-visible/email:opacity-85 text-sky-300 transition-opacity"
          aria-hidden="true"
        />
      </span>

      {/* Copied overlay layer inside the exact same grid cell (0px layout shift) */}
      <span
        aria-hidden={!copied}
        className={`col-start-1 row-start-1 inline-flex items-center justify-center gap-1 text-emerald-300 font-medium whitespace-nowrap transition-opacity duration-150 ${
          copied ? 'opacity-100' : 'opacity-0 invisible pointer-events-none'
        }`}
      >
        <Check className="w-3 h-3 text-emerald-300 shrink-0" aria-hidden="true" />
        <span>Copied</span>
      </span>
    </button>
  );
};
