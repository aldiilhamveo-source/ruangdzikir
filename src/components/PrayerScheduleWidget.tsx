import React, { useState, useEffect, useMemo } from 'react';
import { Calendar, Clock, ChevronDown } from 'lucide-react';
import { PrayerTimesDict, LocationCoords } from '../utils/prayer';
import {
  MihrabMosqueArchSvg,
  MosqueIconSvg,
  PrayerHorizonIcon,
  getTimeOfDay,
} from './ui/IslamicAtmosphereArtwork';

interface PrayerScheduleWidgetProps {
  computedPrayers: PrayerTimesDict;
  userCoords: LocationCoords | null;
  locationStatus?: 'allowed' | 'declined' | 'pending' | 'later';
  requestUserLocation: () => void;
  requestingLocation?: boolean;
  onOpenSchedule?: () => void;
  themeColor?: 'blue' | 'pink';
}

interface PrayerItem {
  key: keyof PrayerTimesDict;
  name: string;
  time: Date;
  timeStr: string;
  quote: string;
}

const PRAYER_QUOTES: Record<keyof PrayerTimesDict, string> = {
  subuh: '“Mulai hari dengan doa.”',
  dzuhur: '“Jeda sejenak ingat-Nya.”',
  ashar: '“Sempurnakan sore dengan syukur.”',
  maghrib: '“Sambut senja dengan ketenangan.”',
  isya: '“Tutup malam dengan istighfar.”',
};

export default function PrayerScheduleWidget({
  computedPrayers,
  userCoords,
  requestUserLocation,
  requestingLocation = false,
  onOpenSchedule,
  themeColor = 'blue',
}: PrayerScheduleWidgetProps) {
  const isPink = themeColor === 'pink';
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const pad = (num: number) => String(num).padStart(2, '0');

  const prayers: PrayerItem[] = useMemo(() => {
    return [
      {
        key: 'subuh',
        name: 'Subuh',
        time: computedPrayers.subuh,
        timeStr: `${pad(computedPrayers.subuh.getHours())}:${pad(computedPrayers.subuh.getMinutes())}`,
        quote: PRAYER_QUOTES.subuh,
      },
      {
        key: 'dzuhur',
        name: 'Dzuhur',
        time: computedPrayers.dzuhur,
        timeStr: `${pad(computedPrayers.dzuhur.getHours())}:${pad(computedPrayers.dzuhur.getMinutes())}`,
        quote: PRAYER_QUOTES.dzuhur,
      },
      {
        key: 'ashar',
        name: 'Ashar',
        time: computedPrayers.ashar,
        timeStr: `${pad(computedPrayers.ashar.getHours())}:${pad(computedPrayers.ashar.getMinutes())}`,
        quote: PRAYER_QUOTES.ashar,
      },
      {
        key: 'maghrib',
        name: 'Maghrib',
        time: computedPrayers.maghrib,
        timeStr: `${pad(computedPrayers.maghrib.getHours())}:${pad(computedPrayers.maghrib.getMinutes())}`,
        quote: PRAYER_QUOTES.maghrib,
      },
      {
        key: 'isya',
        name: 'Isya',
        time: computedPrayers.isya,
        timeStr: `${pad(computedPrayers.isya.getHours())}:${pad(computedPrayers.isya.getMinutes())}`,
        quote: PRAYER_QUOTES.isya,
      },
    ];
  }, [computedPrayers]);

  const upcomingIdx = useMemo(() => {
    const currentMs = now.getTime();
    for (let i = 0; i < prayers.length; i++) {
      if (prayers[i].time.getTime() > currentMs) {
        return i;
      }
    }
    return 0;
  }, [prayers, now]);

  const upcomingPrayer = prayers[upcomingIdx];

  const countdownText = useMemo(() => {
    const currentMs = now.getTime();
    let targetTime = upcomingPrayer.time.getTime();

    if (upcomingIdx === 0 && currentMs > prayers[4].time.getTime()) {
      targetTime += 24 * 60 * 60 * 1000;
    }

    const diffMs = targetTime - currentMs;
    const totalSecs = Math.max(0, Math.floor(diffMs / 1000));
    const hours = Math.floor(totalSecs / 3600);
    const mins = Math.floor((totalSecs % 3600) / 60);
    const secs = totalSecs % 60;

    if (hours > 0) {
      return `${hours}j ${mins}m lagi`;
    }
    if (mins > 0) {
      return `${mins}m ${secs}d lagi`;
    }
    return `${totalSecs}d lagi`;
  }, [upcomingPrayer, now, upcomingIdx, prayers]);

  const headerDateStr = useMemo(() => {
    const days = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    return `${days[now.getDay()]}, ${now.getDate()} ${months[now.getMonth()]}`;
  }, [now]);

  const headerTimeStr = useMemo(() => {
    return `${pad(now.getHours())}:${pad(now.getMinutes())}`;
  }, [now]);

  const cityName = useMemo(() => {
    if (userCoords?.city && userCoords.city.trim().length > 0) {
      return userCoords.city.split(',')[0].trim();
    }
    return 'Semarang';
  }, [userCoords]);

  return (
    <div className="relative pt-2.5 select-none">
      {/* Smooth Architectural Dome Crest peeking softly behind top edge */}
      <div
        className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-32 h-5 z-0 opacity-75 dark:opacity-50"
        aria-hidden="true"
      >
        <svg viewBox="0 0 128 22" className="w-full h-full">
          <path
            d="M2 22 C 26 22, 42 13, 64 2.5 C 86 13, 102 22, 126 22 Z"
            fill="var(--glass-bg-elevated)"
            stroke="var(--glass-border)"
            strokeWidth="1"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      {/* Main Centerpiece Frosted Glass Card */}
      <div className="relative z-10 glass-panel rounded-[28px] p-4 sm:p-5 overflow-hidden">
        {/* Subtle Internal Top Specular Highlight */}
        <div
          className="pointer-events-none absolute inset-x-8 top-0 h-px opacity-80"
          style={{
            background: 'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.82) 50%, transparent 100%)',
          }}
        />

        {/* 1. Header Row: Mosque Squircle + City | Compact Date + Time Capsule */}
        <div className="flex items-center justify-between gap-2 pb-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onOpenSchedule || requestUserLocation}
              className="w-10 h-10 rounded-[14px] flex items-center justify-center shrink-0 border transition-transform active:scale-95 cursor-pointer"
              style={{
                background: 'var(--primary-soft)',
                borderColor: 'var(--glass-border-accent)',
                color: 'var(--text-accent)',
                boxShadow: 'var(--glass-inset)',
              }}
              aria-label="Lihat detail jadwal sholat"
            >
              <MosqueIconSvg className="w-[21px] h-[21px]" />
            </button>

            <div className="flex flex-col min-w-0 text-left">
              <span
                className="text-[14.5px] font-extrabold leading-tight tracking-tight whitespace-nowrap"
                style={{ color: 'var(--text-primary)' }}
              >
                Jadwal Sholat
              </span>
              <button
                type="button"
                onClick={requestUserLocation}
                title="Ketuk untuk perbarui lokasi GPS"
                className="inline-flex items-center gap-1 text-[11.5px] font-medium cursor-pointer hover:opacity-80 transition-opacity text-left min-w-0 mt-0.5"
                style={{ color: 'var(--text-secondary)' }}
              >
                <span className="truncate max-w-[116px]">{cityName}</span>
                {requestingLocation ? (
                  <span
                    className="w-2.5 h-2.5 border-[1.5px] border-t-transparent rounded-full animate-spin shrink-0"
                    style={{ borderColor: 'var(--primary)' }}
                  />
                ) : (
                  <ChevronDown className="w-3 h-3 shrink-0 opacity-75" strokeWidth={2.2} />
                )}
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div
              className="hidden min-[360px]:flex items-center gap-1 text-[11px] font-medium whitespace-nowrap"
              style={{ color: 'var(--text-secondary)' }}
            >
              <Calendar className="w-3.5 h-3.5 opacity-75 shrink-0" strokeWidth={1.85} />
              <span>{headerDateStr}</span>
            </div>

            <div
              className="px-2.5 py-1 rounded-full border text-[12.5px] font-extrabold tabular-nums tracking-tight whitespace-nowrap"
              style={{
                background: 'var(--primary-soft)',
                borderColor: 'var(--glass-border-accent)',
                color: 'var(--text-primary)',
                boxShadow: '0 4px 14px var(--primary-shadow), var(--glass-inset)',
              }}
            >
              {headerTimeStr}
            </div>
          </div>
        </div>

        {/* 2. Centered Divider with Overlapping "Next Prayer" Action Pill */}
        <div className="relative flex items-center justify-center my-0.5">
          <div
            className="w-full h-px"
            style={{ background: 'var(--divider-color)' }}
          />
          {onOpenSchedule ? (
            <button
              type="button"
              onClick={onOpenSchedule}
              className="absolute px-4 py-1 rounded-full text-[11px] font-bold text-white tracking-wide cursor-pointer active:scale-95 transition-transform whitespace-nowrap"
              style={{
                background: 'var(--primary-gradient)',
                boxShadow: '0 6px 18px var(--primary-glow), inset 0 1px 0 rgba(255,255,255,0.45)',
              }}
            >
              Sholat Berikutnya
            </button>
          ) : (
            <span
              className="absolute px-4 py-1 rounded-full text-[11px] font-bold text-white tracking-wide whitespace-nowrap"
              style={{
                background: 'var(--primary-gradient)',
                boxShadow: '0 6px 18px var(--primary-glow), inset 0 1px 0 rgba(255,255,255,0.45)',
              }}
            >
              Sholat Berikutnya
            </span>
          )}
        </div>

        {/* 3. Next Prayer Split Hero */}
        <div
          onClick={onOpenSchedule}
          className={`flex items-center justify-between gap-2.5 sm:gap-3.5 pt-5 pb-4 ${
            onOpenSchedule ? 'cursor-pointer' : ''
          }`}
        >
          {/* Left: Smooth Pointed Mihrab Arch Illustration (matched 128:140 aspect ratio) */}
          <div className="w-[92px] h-[100px] sm:w-[104px] sm:h-[114px] shrink-0">
            <MihrabMosqueArchSvg isPink={isPink} timeOfDay={getTimeOfDay(now)} />
          </div>

          {/* Center: Upcoming Prayer Name, Big Time & Live Countdown */}
          <div className="flex-1 min-w-0 flex flex-col justify-center">
            <span
              className="text-[18px] sm:text-[20px] font-bold leading-tight tracking-tight"
              style={{ color: 'var(--text-primary)' }}
            >
              {upcomingPrayer.name}
            </span>
            <span
              className="text-[32px] sm:text-[37px] font-extrabold leading-[1.06] tracking-tight tabular-nums mt-0.5"
              style={{ color: 'var(--text-primary)' }}
            >
              {upcomingPrayer.timeStr}
            </span>
            <div
              className="flex items-center gap-1.5 mt-1.5 text-[11.5px] font-semibold tabular-nums whitespace-nowrap"
              style={{ color: 'var(--text-secondary)' }}
            >
              <Clock className="w-3.5 h-3.5 shrink-0 opacity-85" strokeWidth={1.9} />
              <span>{countdownText}</span>
            </div>
          </div>

          {/* Right: Vertical Rule + Italic Quote + Smooth Sparkle Ornament Divider */}
          <div
            className="hidden min-[345px]:flex flex-col items-center justify-center pl-2.5 sm:pl-3 border-l max-w-[106px] sm:max-w-[116px] shrink-0"
            style={{ borderColor: 'var(--divider-color)' }}
          >
            <p
              className="text-[11px] sm:text-[11.5px] italic text-center leading-snug font-medium"
              style={{ color: 'var(--text-secondary)' }}
            >
              {upcomingPrayer.quote}
            </p>
            <div className="flex items-center gap-1.5 w-full mt-2.5 opacity-80">
              <div className="flex-1 h-px" style={{ background: 'var(--divider-color)' }} />
              <svg className="w-2.5 h-2.5 shrink-0" viewBox="0 0 12 12" fill="var(--primary)" aria-hidden="true">
                <path d="M6 0.6 Q6.6 5.4 11.4 6 Q6.6 6.6 6 11.4 Q5.4 6.6 0.6 6 Q5.4 5.4 6 0.6 Z" />
              </svg>
              <div className="flex-1 h-px" style={{ background: 'var(--divider-color)' }} />
            </div>
          </div>
        </div>

        {/* 4. Bottom 5-Prayer Inner Frosted Tray Strip */}
        <div
          className="grid grid-cols-5 items-stretch rounded-[20px] p-1 border"
          style={{
            background: 'var(--glass-bg-subtle)',
            borderColor: 'var(--glass-border)',
            boxShadow: 'var(--glass-inset)',
          }}
        >
          {prayers.map((p, idx) => {
            const isUpcoming = idx === upcomingIdx;
            return (
              <button
                key={p.key}
                type="button"
                onClick={onOpenSchedule}
                className="relative flex flex-col items-center justify-center py-2.5 px-1 rounded-[16px] transition-all cursor-pointer"
                style={
                  isUpcoming
                    ? {
                        background: 'var(--glass-bg-elevated)',
                        border: '1px solid var(--glass-border-accent)',
                        boxShadow: '0 8px 20px var(--primary-shadow), var(--glass-inset)',
                      }
                    : undefined
                }
              >
                {idx > 0 && !isUpcoming && idx - 1 !== upcomingIdx && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute left-0 top-1/2 -translate-y-1/2 w-px h-9"
                    style={{ background: 'var(--divider-color)' }}
                  />
                )}
                <div
                  className="mb-1.5"
                  style={{
                    color: isUpcoming ? 'var(--primary)' : 'var(--text-secondary)',
                  }}
                >
                  <PrayerHorizonIcon type={p.key} className="w-[18px] h-[18px]" />
                </div>

                <span
                  className="text-[10.5px] leading-none tracking-tight"
                  style={{
                    color: isUpcoming ? 'var(--text-primary)' : 'var(--text-secondary)',
                    fontWeight: isUpcoming ? 700 : 500,
                  }}
                >
                  {p.name}
                </span>

                <span
                  className="text-[11.5px] sm:text-[12px] mt-1 tabular-nums leading-none"
                  style={{
                    color: isUpcoming ? 'var(--text-accent)' : 'var(--text-primary)',
                    fontWeight: isUpcoming ? 800 : 600,
                  }}
                >
                  {p.timeStr}
                </span>

                {/* Glowing active indicator */}
                {isUpcoming && (
                  <span
                    className="mt-1.5 w-6 h-[3px] rounded-full"
                    style={{
                      background: 'var(--primary-gradient)',
                      boxShadow: '0 0 8px var(--primary-glow)',
                    }}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
