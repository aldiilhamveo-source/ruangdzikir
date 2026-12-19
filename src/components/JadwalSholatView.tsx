import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'motion/react';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { SkyAtmosphere } from './SkyAtmosphere';
import { GlassCard, GlassIconBadge } from './ui/GlassUI';
import { MosqueIconSvg, PrayerHorizonIcon } from './ui/IslamicAtmosphereArtwork';
import { PrayerCountdown } from './PrayerCountdown';
import {
  LocationCoords,
  PrayerTimesDict,
  calculatePrayerTimes,
  getFallbackPrayerTimes,
  fetchCityName,
  getNextPrayer,
} from '../utils/prayer';

interface JadwalSholatViewProps {
  navigateTo: (tab: string, category?: string | null) => void;
  themeColor?: 'blue' | 'pink';
}

interface Point2D {
  x: number;
  y: number;
}

interface CubicSegment {
  p0: Point2D;
  c1: Point2D;
  c2: Point2D;
  p1: Point2D;
}

const TIMELINE_POINTS: readonly Point2D[] = [
  { x: 28, y: 68 },
  { x: 99, y: 28 },
  { x: 170, y: 16 },
  { x: 241, y: 36 },
  { x: 312, y: 68 },
];

const BASELINE_Y = 70;

const BEZIER_SEGMENTS: readonly CubicSegment[] = [
  { p0: TIMELINE_POINTS[0], c1: { x: 54, y: 54 }, c2: { x: 74, y: 33 }, p1: TIMELINE_POINTS[1] },
  { p0: TIMELINE_POINTS[1], c1: { x: 124, y: 23 }, c2: { x: 146, y: 16 }, p1: TIMELINE_POINTS[2] },
  { p0: TIMELINE_POINTS[2], c1: { x: 194, y: 16 }, c2: { x: 216, y: 25 }, p1: TIMELINE_POINTS[3] },
  { p0: TIMELINE_POINTS[3], c1: { x: 266, y: 47 }, c2: { x: 286, y: 60 }, p1: TIMELINE_POINTS[4] },
];

function evalCubicBezier(seg: CubicSegment, t: number): Point2D {
  const mt = 1 - t;
  const mt2 = mt * mt;
  const t2 = t * t;
  return {
    x: mt2 * mt * seg.p0.x + 3 * mt2 * t * seg.c1.x + 3 * mt * t2 * seg.c2.x + t2 * t * seg.p1.x,
    y: mt2 * mt * seg.p0.y + 3 * mt2 * t * seg.c1.y + 3 * mt * t2 * seg.c2.y + t2 * t * seg.p1.y,
  };
}

const FULL_CURVE_D = [
  `M ${BEZIER_SEGMENTS[0].p0.x} ${BEZIER_SEGMENTS[0].p0.y}`,
  ...BEZIER_SEGMENTS.map((s) => `C ${s.c1.x} ${s.c1.y}, ${s.c2.x} ${s.c2.y}, ${s.p1.x} ${s.p1.y}`),
].join(' ');

const FULL_AREA_D = `${FULL_CURVE_D} L ${TIMELINE_POINTS[4].x} ${BASELINE_Y} L ${TIMELINE_POINTS[0].x} ${BASELINE_Y} Z`;

export default function JadwalSholatView({ navigateTo, themeColor = 'blue' }: JadwalSholatViewProps) {
  const isPink = themeColor === 'pink';
  const [userCoords, setUserCoords] = useLocalStorage<LocationCoords | null>('ruangDzikir_userLocationCoords', null);
  const [, setLocationStatus] = useLocalStorage<'allowed' | 'declined' | 'pending' | 'later'>('ruangDzikir_userLocationStatus', 'pending');
  const [requestingLocation, setRequestingLocation] = useState(false);
  const [nowTime, setNowTime] = useState<Date>(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNowTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const requestUserLocation = () => {
    if (!navigator.geolocation) return;
    setRequestingLocation(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        let city = 'Lokasi aktif';
        try {
          city = await fetchCityName(lat, lng);
        } catch {
          // keep fallback city name
        }
        setUserCoords({ lat, lng, city, updatedAt: Date.now() });
        setLocationStatus('allowed');
        setRequestingLocation(false);
      },
      () => {
        setLocationStatus('declined');
        setRequestingLocation(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 86400000 }
    );
  };

  const computedPrayers: PrayerTimesDict = useMemo(() => {
    return userCoords
      ? calculatePrayerTimes(userCoords.lat, userCoords.lng, nowTime)
      : getFallbackPrayerTimes(nowTime);
  }, [userCoords, nowTime]);

  const nextPrayer = useMemo(
    () => getNextPrayer(computedPrayers, nowTime, userCoords?.lat, userCoords?.lng),
    [computedPrayers, nowTime, userCoords]
  );

  const pad = (n: number) => String(n).padStart(2, '0');
  const formatTime = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

  const prayers = useMemo(
    () => [
      { key: 'subuh' as const, name: 'Subuh', sub: 'Fajar Shadiq', time: computedPrayers.subuh, timeStr: formatTime(computedPrayers.subuh) },
      { key: 'dzuhur' as const, name: 'Dzuhur', sub: 'Tengah Hari', time: computedPrayers.dzuhur, timeStr: formatTime(computedPrayers.dzuhur) },
      { key: 'ashar' as const, name: 'Ashar', sub: 'Sore Hari', time: computedPrayers.ashar, timeStr: formatTime(computedPrayers.ashar) },
      { key: 'maghrib' as const, name: 'Maghrib', sub: 'Terbenam Matahari', time: computedPrayers.maghrib, timeStr: formatTime(computedPrayers.maghrib) },
      { key: 'isya' as const, name: 'Isya', sub: 'Malam Hari', time: computedPrayers.isya, timeStr: formatTime(computedPrayers.isya) },
    ],
    [computedPrayers]
  );

  const upcomingIdx = useMemo(() => {
    const currentMs = nowTime.getTime();
    for (let i = 0; i < prayers.length; i++) {
      if (prayers[i].time.getTime() > currentMs) return i;
    }
    return 0;
  }, [prayers, nowTime]);

  const isAfterIsya = nowTime.getTime() >= prayers[4].time.getTime();

  const { isDaytimeSpan, orbPt, activeClipWidth } = useMemo(() => {
    const currentMs = nowTime.getTime();
    const subuhTime = prayers[0].time.getTime();
    const isyaTime = prayers[4].time.getTime();

    if (currentMs >= isyaTime) {
      return { isDaytimeSpan: false, orbPt: TIMELINE_POINTS[4], activeClipWidth: 340 };
    }
    if (currentMs < subuhTime) {
      return { isDaytimeSpan: false, orbPt: TIMELINE_POINTS[0], activeClipWidth: 0 };
    }
    let spanIdx = 0;
    for (let i = 0; i < prayers.length - 1; i++) {
      if (currentMs >= prayers[i].time.getTime() && currentMs < prayers[i + 1].time.getTime()) {
        spanIdx = i;
        break;
      }
    }
    const start = prayers[spanIdx].time.getTime();
    const end = prayers[spanIdx + 1].time.getTime();
    const ratio = Math.max(0, Math.min(1, (currentMs - start) / (end - start)));
    const pt = evalCubicBezier(BEZIER_SEGMENTS[spanIdx], ratio);
    return { isDaytimeSpan: true, orbPt: pt, activeClipWidth: pt.x };
  }, [nowTime, prayers]);

  const hijriLabel = useMemo(() => {
    try {
      return new Intl.DateTimeFormat('id-ID-u-ca-islamic-umalqura', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }).format(nowTime);
    } catch {
      return 'Kalender Hijriah';
    }
  }, [nowTime]);

  const gregorianLabel = useMemo(() => {
    return new Intl.DateTimeFormat('id-ID', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(nowTime);
  }, [nowTime]);

  const accentHex = isPink ? '#F14379' : '#3484F7';
  const accentLightHex = isPink ? '#FF8CB8' : '#6EB5FF';

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.18 }}
      className="flex flex-col gap-5 p-6 max-w-md mx-auto w-full pb-36 relative min-h-full"
    >
      <SkyAtmosphere themeColor={themeColor} />

      {/* Top Atmospheric Title & GPS Pill */}
      <header
        className="flex items-start justify-between relative z-10 gap-3"
        style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 12px)' }}
      >
        <div className="flex flex-col min-w-0">
          <span
            className="text-[10px] font-extrabold tracking-[0.16em] uppercase"
            style={{ color: 'var(--text-accent)' }}
          >
            WAKTU SHOLAT HARIAN
          </span>
          <h1
            className="text-2xl font-extrabold tracking-tight mt-0.5"
            style={{ color: 'var(--text-primary)' }}
          >
            Jadwal Sholat
          </h1>
          <p className="text-xs font-medium mt-0.5" style={{ color: 'var(--text-secondary)' }}>
            {gregorianLabel} • {hijriLabel}
          </p>
        </div>

        <button
          type="button"
          onClick={requestUserLocation}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full glass-card text-xs font-bold shrink-0 cursor-pointer active:scale-95 transition-transform"
          style={{ color: 'var(--text-primary)' }}
        >
          {requestingLocation ? (
            <span
              className="w-3.5 h-3.5 border-2 border-t-transparent rounded-full animate-spin"
              style={{ borderColor: accentHex }}
            />
          ) : (
            <svg className="w-3.5 h-3.5" style={{ color: accentHex }} fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 21s-6-5.33-6-10a6 6 0 1 1 12 0c0 4.67-6 10-6 10z" />
              <circle cx="12" cy="11" r="2.2" />
            </svg>
          )}
          <span className="max-w-[96px] truncate">
            {userCoords?.city ? userCoords.city.split(',')[0].trim() : 'Semarang'}
          </span>
        </button>
      </header>

      {/* Hero Next Prayer Countdown Card */}
      <GlassCard elevated className="p-5 relative overflow-hidden z-10">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <GlassIconBadge size="md" accent>
              <MosqueIconSvg className="w-5 h-5" />
            </GlassIconBadge>
            <div className="flex flex-col min-w-0">
              <span
                className="text-[10px] font-extrabold uppercase tracking-[0.12em] whitespace-nowrap"
                style={{ color: 'var(--text-accent)' }}
              >
                Sholat Berikutnya
              </span>
              <h2
                className="text-[22px] font-extrabold tracking-tight leading-tight mt-0.5 truncate"
                style={{ color: 'var(--text-primary)' }}
              >
                {nextPrayer.name}
              </h2>
            </div>
          </div>

          <div
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl shrink-0"
            style={{
              background: 'var(--primary-soft)',
              border: '1px solid var(--glass-border-accent)',
              boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.35)',
            }}
          >
            <svg
              className="w-3.5 h-3.5 shrink-0"
              style={{ color: 'var(--text-accent)', opacity: 0.85 }}
              fill="none"
              stroke="currentColor"
              strokeWidth="2.3"
              viewBox="0 0 24 24"
            >
              <circle cx="12" cy="12" r="9" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 7.5V12l3 1.75" />
            </svg>
            <span
              className="text-[15.5px] font-extrabold tabular-nums leading-none"
              style={{ color: 'var(--text-accent)' }}
            >
              {formatTime(nextPrayer.time)}
            </span>
          </div>
        </div>

        <div
          className="mt-4 px-4 py-3 rounded-2xl flex items-center justify-between gap-3 relative overflow-hidden"
          style={{
            background: 'var(--primary-gradient)',
            border: '1px solid rgba(255, 255, 255, 0.24)',
            boxShadow: '0 8px 22px var(--primary-shadow), inset 0 1px 0 rgba(255, 255, 255, 0.36)',
          }}
        >
          {/* Soft specular glass sheen */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-8 -left-6 w-36 h-24 rounded-full blur-2xl"
            style={{ background: 'rgba(255, 255, 255, 0.24)' }}
          />
          <div className="relative z-10 flex items-center gap-2 shrink-0">
            <span
              className="w-1.5 h-1.5 rounded-full bg-white animate-pulse"
              style={{ boxShadow: '0 0 8px rgba(255, 255, 255, 0.85)' }}
            />
            <span className="text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-white/90">
              Sisa Waktu
            </span>
          </div>
          <div className="relative z-10">
            <PrayerCountdown
              seconds={nextPrayer.countdownSeconds}
              textColorClass="text-[18px] font-extrabold tracking-tight"
              style={{
                color: '#FFFFFF',
                textShadow: '0 1px 8px rgba(0, 0, 0, 0.14)',
              }}
            />
          </div>
        </div>

        {/* Full-Width Solar Arc Curve Visualization */}
        <div className="w-full pt-4 mt-4 border-t" style={{ borderColor: 'var(--divider-color)' }}>
          <svg viewBox="0 0 340 116" className="w-full h-auto overflow-visible select-none">
            <defs>
              <linearGradient id="jadwalArcAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={accentHex} stopOpacity="0.34" />
                <stop offset="100%" stopColor={accentHex} stopOpacity="0.0" />
              </linearGradient>
              <linearGradient id="jadwalArcStrokeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor={accentHex} />
                <stop offset="100%" stopColor={accentLightHex} />
              </linearGradient>
              <clipPath id="jadwalTimelineClip">
                <rect x="0" y="0" width={activeClipWidth} height="116" style={{ transition: 'width 1s linear' }} />
              </clipPath>
            </defs>

            <line x1="12" y1={BASELINE_Y} x2="328" y2={BASELINE_Y} stroke="var(--divider-color)" strokeWidth="1" />

            {TIMELINE_POINTS.map((pt, idx) => {
              const isUpcoming = idx === upcomingIdx;
              return (
                <line
                  key={idx}
                  x1={pt.x}
                  y1={pt.y + 4}
                  x2={pt.x}
                  y2={BASELINE_Y}
                  stroke={isUpcoming ? accentHex : 'var(--divider-color)'}
                  strokeWidth={isUpcoming ? '1.2' : '0.9'}
                  strokeDasharray="2.5 3"
                  opacity={isUpcoming ? 0.8 : 0.6}
                />
              );
            })}

            <path d={FULL_CURVE_D} fill="none" stroke="var(--divider-color)" strokeWidth="2" strokeLinecap="round" />

            <g clipPath="url(#jadwalTimelineClip)">
              <path d={FULL_AREA_D} fill="url(#jadwalArcAreaGrad)" />
              <path
                d={FULL_CURVE_D}
                fill="none"
                stroke="url(#jadwalArcStrokeGrad)"
                strokeWidth="2.4"
                strokeLinecap="round"
                opacity={isAfterIsya ? 0.65 : 1}
              />
            </g>

            {isDaytimeSpan && (
              <g>
                <circle cx={orbPt.x} cy={orbPt.y} r="7.5" fill={accentHex} opacity="0.28" />
                <circle
                  cx={orbPt.x}
                  cy={orbPt.y}
                  r="3.4"
                  fill="#FFFFFF"
                  stroke={accentHex}
                  strokeWidth="1.8"
                  style={{ filter: `drop-shadow(0 0 5px ${accentHex})` }}
                />
              </g>
            )}

            {prayers.map((p, idx) => {
              const pt = TIMELINE_POINTS[idx];
              const isUpcoming = idx === upcomingIdx;
              const isPast = isAfterIsya || idx < upcomingIdx;
              return (
                <g key={p.key}>
                  {isUpcoming ? (
                    <>
                      <circle cx={pt.x} cy={pt.y} r="9" fill={accentHex} opacity="0.25" className="animate-pulse" />
                      <circle cx={pt.x} cy={pt.y} r="4.3" fill="#FFFFFF" stroke={accentHex} strokeWidth="2" />
                    </>
                  ) : (
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r="3"
                      fill={isPast ? accentHex : 'var(--glass-bg-elevated)'}
                      stroke={isPast ? accentLightHex : 'var(--text-muted)'}
                      strokeWidth="1.3"
                    />
                  )}
                  <text
                    x={pt.x}
                    y="90"
                    textAnchor="middle"
                    fill={isUpcoming ? 'var(--text-primary)' : 'var(--text-secondary)'}
                    fontWeight={isUpcoming ? '800' : '600'}
                    fontSize="10.5"
                    fontFamily="var(--font-sans)"
                  >
                    {p.name}
                  </text>
                  <text
                    x={pt.x}
                    y="105"
                    textAnchor="middle"
                    fill={isUpcoming ? accentHex : 'var(--text-muted)'}
                    fontWeight={isUpcoming ? '800' : '600'}
                    fontSize="10.5"
                    fontFamily="var(--font-sans)"
                    style={{ fontVariantNumeric: 'tabular-nums' }}
                  >
                    {p.timeStr}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </GlassCard>

      {/* Complete 5-Prayer List Cards */}
      <div className="flex flex-col gap-2.5 z-10">
        {prayers.map((p, idx) => {
          const isUpcoming = idx === upcomingIdx;
          const isPast = isAfterIsya || idx < upcomingIdx;
          return (
            <GlassCard
              key={p.key}
              elevated={isUpcoming}
              className="p-4 flex items-center justify-between transition-all"
              style={
                isUpcoming
                  ? {
                      borderColor: 'var(--glass-border-accent)',
                      boxShadow: '0 10px 28px var(--primary-shadow), var(--glass-inset)',
                    }
                  : undefined
              }
            >
              <div className="flex items-center gap-3.5">
                <GlassIconBadge size="md" accent={isUpcoming}>
                  <PrayerHorizonIcon type={p.key} className="w-5 h-5" />
                </GlassIconBadge>
                <div className="flex flex-col">
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-[15px]" style={{ color: 'var(--text-primary)' }}>
                      {p.name}
                    </span>
                    {isUpcoming && (
                      <span
                        className="text-[9.5px] font-extrabold uppercase px-2 py-0.5 rounded-full text-white"
                        style={{ background: 'var(--primary-gradient)' }}
                      >
                        Berikutnya
                      </span>
                    )}
                    {isPast && !isUpcoming && (
                      <span
                        className="text-[9.5px] font-bold uppercase px-2 py-0.5 rounded-full glass-subtle"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        Terlewat
                      </span>
                    )}
                  </div>
                  <span className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                    {p.sub}
                  </span>
                </div>
              </div>

              <span
                className="text-lg font-extrabold tabular-nums"
                style={{ color: isUpcoming ? 'var(--text-accent)' : 'var(--text-primary)' }}
              >
                {p.timeStr}
              </span>
            </GlassCard>
          );
        })}
      </div>

      {/* Quick Action Link to Dzikir Setelah Sholat */}
      <GlassCard
        interactive
        onClick={() => navigateTo('setelah-sholat')}
        className="p-4 flex items-center justify-between z-10"
      >
        <div className="flex items-center gap-3">
          <GlassIconBadge size="md">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </GlassIconBadge>
          <div>
            <h3 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
              Dzikir Setelah Sholat
            </h3>
            <p className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              Panduan wirid & bacaan sunnah bakda sholat fardhu
            </p>
          </div>
        </div>
        <div
          className="w-8 h-8 rounded-full glass-subtle flex items-center justify-center shrink-0"
          style={{ color: 'var(--text-secondary)' }}
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.4" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
          </svg>
        </div>
      </GlassCard>

      {/* Quick Action Link to Arah Kiblat Compass */}
      <GlassCard
        interactive
        onClick={() => navigateTo('kiblat')}
        className="p-4 flex items-center justify-between z-10"
      >
        <div className="flex items-center gap-3">
          <GlassIconBadge size="md" accent>
            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <circle cx="12" cy="12" r="9" />
              <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" />
            </svg>
          </GlassIconBadge>
          <div>
            <h3 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
              Arah Kiblat
            </h3>
            <p className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              Kompas Ka&apos;bah presisi sesuai koordinat lokasimu
            </p>
          </div>
        </div>
        <div
          className="w-8 h-8 rounded-full glass-subtle flex items-center justify-center shrink-0"
          style={{ color: 'var(--text-secondary)' }}
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.4" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
          </svg>
        </div>
      </GlassCard>
    </motion.div>
  );
}
