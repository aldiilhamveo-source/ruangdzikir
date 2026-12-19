import React, { useState, useEffect, useRef } from 'react';

interface TickerDigitProps {
  digit: string;
}

const TickerDigit: React.FC<TickerDigitProps> = React.memo(({ digit }) => {
  const [displayDigit, setDisplayDigit] = useState(digit);
  const [prevDigit, setPrevDigit] = useState<string | null>(null);
  const [isRolling, setIsRolling] = useState(false);
  const prevPropRef = useRef(digit);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (digit !== prevPropRef.current) {
      const oldVal = prevPropRef.current;
      prevPropRef.current = digit;
      
      setPrevDigit(oldVal);
      setDisplayDigit(digit);
      setIsRolling(true);

      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }

      timerRef.current = setTimeout(() => {
        setIsRolling(false);
        setPrevDigit(null);
      }, 300);
    }
  }, [digit]);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  return (
    <span className="ticker-digit-box" aria-hidden="true">
      {isRolling && prevDigit !== null ? (
        <>
          <span className="ticker-digit ticker-digit-exit">
            {prevDigit}
          </span>
          <span className="ticker-digit ticker-digit-enter">
            {displayDigit}
          </span>
        </>
      ) : (
        <span className="ticker-digit ticker-digit-static">
          {displayDigit}
        </span>
      )}
    </span>
  );
});

TickerDigit.displayName = 'TickerDigit';

export interface PrayerCountdownProps {
  seconds: number;
  textColorClass?: string;
  className?: string;
  style?: React.CSSProperties;
}

export const PrayerCountdown: React.FC<PrayerCountdownProps> = React.memo(({
  seconds,
  textColorClass = 'text-[17px] font-extrabold',
  className = '',
  style,
}) => {
  const safeSecs = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
  const h = Math.floor(safeSecs / 3600);
  const m = Math.floor((safeSecs % 3600) / 60);
  const s = safeSecs % 60;

  const pad = (num: number) => String(num).padStart(2, '0');
  const hStr = pad(h);
  const mStr = pad(m);
  const sStr = pad(s);

  // Screen-reader accessible string
  const accessibleTime = `${h} jam ${m} menit ${s} detik`;

  return (
    <div
      className={`countdown-value ${textColorClass} ${className}`.trim()}
      style={{ color: 'var(--text-accent)', ...style }}
      role="timer"
      aria-label={accessibleTime}
    >
      <TickerDigit digit={hStr[0]} />
      <TickerDigit digit={hStr[1]} />
      <span className="countdown-separator" aria-hidden="true">:</span>
      <TickerDigit digit={mStr[0]} />
      <TickerDigit digit={mStr[1]} />
      <span className="countdown-separator" aria-hidden="true">:</span>
      <TickerDigit digit={sStr[0]} />
      <TickerDigit digit={sStr[1]} />
    </div>
  );
});

PrayerCountdown.displayName = 'PrayerCountdown';
