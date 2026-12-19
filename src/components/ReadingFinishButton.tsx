import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

interface ReadingFinishButtonProps {
  onClick: (e: React.MouseEvent<HTMLButtonElement>) => void;
  label?: string;
  disabled?: boolean;
}

export default function ReadingFinishButton({
  onClick,
  label = 'Selesai Dibaca',
  disabled = false,
}: ReadingFinishButtonProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    return () => setMounted(false);
  }, []);

  if (!mounted) return null;

  return createPortal(
    <div className="reading-finish-wrapper enter pb-safe">
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        className="reading-finish-button"
      >
        <svg className="w-4.5 h-4.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
        </svg>
        <span>{label}</span>
      </button>
    </div>,
    document.body
  );
}
