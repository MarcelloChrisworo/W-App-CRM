import React from 'react';
import { X } from 'lucide-react';

interface OverlayModalProps {
  open: boolean;
  onClose?: () => void;
  title?: string;
  children: React.ReactNode;
}

export function OverlayModal({ open, onClose, title, children }: OverlayModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#292521]/45 backdrop-blur-[2px] p-0 sm:p-4">
      <div className="w-full max-w-[390px] bg-[#FAF8F5] rounded-t-[24px] sm:rounded-[24px] border border-[#EEE8E1] p-6 shadow-2xl animate-[fadeIn_0.15s_ease-out]">
        {(title || onClose) && (
          <div className="flex items-start justify-between gap-3 mb-4">
            {title ? (
              <h2 className="text-[20px] font-bold text-[#5A3526] leading-snug">
                {title}
              </h2>
            ) : (
              <span />
            )}
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="w-8 h-8 rounded-full flex items-center justify-center text-[#77716B] hover:bg-[#EEE8E1] cursor-pointer"
                aria-label="Tutup"
              >
                <X size={18} />
              </button>
            )}
          </div>
        )}
        {children}
      </div>
    </div>
  );
}
