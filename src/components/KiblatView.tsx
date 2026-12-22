import { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Compass, MapPin, Navigation, RotateCcw } from 'lucide-react';
import AppDetailHeader from './AppDetailHeader';
import { GlassCard, GlassIconBadge } from './ui/GlassUI';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { LocationCoords, fetchCityName } from '../utils/prayer';

const KAABA_LAT = 21.422487;
const KAABA_LNG = 39.826206;

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

function toDeg(rad: number): number {
  return (rad * 180) / Math.PI;
}

function computeQiblaBearing(lat: number, lng: number): number {
  const phi1 = toRad(lat);
  const phi2 = toRad(KAABA_LAT);
  const dLambda = toRad(KAABA_LNG - lng);

  const y = Math.sin(dLambda);
  const x = Math.cos(phi1) * Math.tan(phi2) - Math.sin(phi1) * Math.cos(dLambda);
  const bearing = toDeg(Math.atan2(y, x));
  return (bearing + 360) % 360;
}

function computeDistanceKm(lat: number, lng: number): number {
  const R = 6371;
  const dLat = toRad(KAABA_LAT - lat);
  const dLng = toRad(KAABA_LNG - lng);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat)) * Math.cos(toRad(KAABA_LAT)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function directionLabel(deg: number): string {
  const labels = ['Utara', 'Timur Laut', 'Timur', 'Tenggara', 'Selatan', 'Barat Daya', 'Barat', 'Barat Laut'];
  return labels[Math.round(deg / 45) % 8];
}

interface DeviceOrientationEventiOS extends DeviceOrientationEvent {
  webkitCompassHeading?: number;
}

interface DeviceOrientationStatic {
  requestPermission?: () => Promise<'granted' | 'denied'>;
}

export default function KiblatView({
  onBack,
  themeColor = 'blue',
}: {
  onBack: () => void;
  themeColor?: 'blue' | 'pink';
}) {
  const isPink = themeColor === 'pink';
  const accentHex = isPink ? '#E84A7F' : '#2F7CF6';
  const accentLight = isPink ? '#F05E8F' : '#3D88FA';

  const [userCoords, setUserCoords] = useLocalStorage<LocationCoords | null>(
    'ruangDzikir_userLocationCoords',
    null
  );
  const [requestingGps, setRequestingGps] = useState(false);
  const [heading, setHeading] = useState<number | null>(null);
  const [sensorStatus, setSensorStatus] = useState<'idle' | 'active' | 'denied' | 'unsupported'>('idle');

  const activeCoords = userCoords ?? {
    lat: -6.966667,
    lng: 110.416664,
    city: 'Semarang (Default)',
    updatedAt: 0,
  };

  const qiblaBearing = useMemo(
    () => computeQiblaBearing(activeCoords.lat, activeCoords.lng),
    [activeCoords.lat, activeCoords.lng]
  );

  const distanceKm = useMemo(
    () => Math.round(computeDistanceKm(activeCoords.lat, activeCoords.lng)),
    [activeCoords.lat, activeCoords.lng]
  );

  const requestGps = () => {
    if (!navigator.geolocation) return;
    setRequestingGps(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        let city = 'Lokasi aktif';
        try {
          city = await fetchCityName(lat, lng);
        } catch {
          // Keep fallback label
        }
        setUserCoords({ lat, lng, city, updatedAt: Date.now() });
        setRequestingGps(false);
      },
      () => {
        setRequestingGps(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const attachOrientation = () => {
    const handler = (ev: Event) => {
      const e = ev as DeviceOrientationEventiOS;
      if (typeof e.webkitCompassHeading === 'number' && !Number.isNaN(e.webkitCompassHeading)) {
        setHeading(e.webkitCompassHeading);
        setSensorStatus('active');
      } else if (typeof e.alpha === 'number' && !Number.isNaN(e.alpha)) {
        setHeading((360 - e.alpha) % 360);
        setSensorStatus('active');
      }
    };
    window.addEventListener('deviceorientationabsolute', handler as EventListener, true);
    window.addEventListener('deviceorientation', handler as EventListener, true);
    return () => {
      window.removeEventListener('deviceorientationabsolute', handler as EventListener, true);
      window.removeEventListener('deviceorientation', handler as EventListener, true);
    };
  };

  const enableCompass = async () => {
    if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) {
      setSensorStatus('unsupported');
      return;
    }
    const ctor = window.DeviceOrientationEvent as unknown as DeviceOrientationStatic;
    if (typeof ctor.requestPermission === 'function') {
      try {
        const result = await ctor.requestPermission();
        if (result === 'granted') {
          setSensorStatus('active');
          attachOrientation();
        } else {
          setSensorStatus('denied');
        }
      } catch {
        setSensorStatus('denied');
      }
    } else {
      setSensorStatus('active');
    }
  };

  useEffect(() => {
    if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) {
      setSensorStatus('unsupported');
      return;
    }
    const ctor = window.DeviceOrientationEvent as unknown as DeviceOrientationStatic;
    if (typeof ctor.requestPermission === 'function') {
      // iOS requires a user tap to request motion permission
      setSensorStatus('idle');
      return;
    }
    const cleanup = attachOrientation();
    return cleanup;
  }, []);

  const deltaAngle = heading === null ? 0 : ((qiblaBearing - heading + 540) % 360) - 180;
  const isAligned = heading !== null && Math.abs(deltaAngle) <= 6;
  const dialRotation = heading === null ? 0 : -heading;
  const needleRotation = qiblaBearing + dialRotation;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 10 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      className="flex flex-col h-full overflow-hidden relative bg-transparent"
    >
      <AppDetailHeader
        title="Arah Kiblat"
        subtitle="Kompas Ka'bah Presisi"
        onBack={onBack}
        rightAction={
          <button
            type="button"
            onClick={requestGps}
            className="w-9 h-9 rounded-full glass-subtle flex items-center justify-center cursor-pointer active:scale-95 transition-transform"
            style={{ color: 'var(--text-accent)' }}
            aria-label="Perbarui lokasi GPS"
          >
            <RotateCcw className={`w-4 h-4 ${requestingGps ? 'animate-spin' : ''}`} strokeWidth={2.1} />
          </button>
        }
      />

      <div
        className="flex-1 overflow-y-auto scrollbar-none px-5 md:px-8 pt-4 flex items-start [@media(orientation:landscape)]:items-center md:items-center justify-center"
        style={{ paddingBottom: 'calc(64px + env(safe-area-inset-bottom))' }}
      >
        <div className="w-full max-w-4xl mx-auto flex flex-col [@media(orientation:landscape)]:flex-row md:flex-row items-center justify-center gap-5 md:gap-10">
        {/* Location Pill (Mobile Portrait Only) */}
        <button
          type="button"
          onClick={requestGps}
          className="inline-flex [@media(orientation:landscape)]:hidden md:hidden items-center gap-2 px-4 py-2 rounded-full glass-card text-xs font-bold cursor-pointer active:scale-95 transition-transform"
          style={{ color: 'var(--text-primary)' }}
        >
          <MapPin className="w-3.5 h-3.5 shrink-0" style={{ color: accentHex }} strokeWidth={2.2} />
          <span className="truncate max-w-[200px]">
            {activeCoords.city.split(',')[0].trim()}
          </span>
          <span className="text-[10.5px] font-semibold" style={{ color: 'var(--text-muted)' }}>
            · {distanceKm.toLocaleString('id-ID')} km ke Makkah
          </span>
        </button>

        {/* Glassmorphic Precision Compass */}
        <div className="relative flex flex-col items-center justify-center w-full max-w-[290px] [@media(orientation:landscape)_and_(max-height:500px)]:max-w-[215px] aspect-square shrink-0">
          {/* Outer Soft Glow */}
          <div
            className="absolute inset-0 rounded-full pointer-events-none transition-opacity duration-300"
            style={{
              background: isAligned
                ? `radial-gradient(circle, ${isPink ? 'rgba(241, 67, 121, 0.32)' : 'rgba(52, 132, 247, 0.32)'} 0%, ${isPink ? 'rgba(241, 67, 121, 0.14)' : 'rgba(52, 132, 247, 0.14)'} 45%, transparent 72%)`
                : `radial-gradient(circle, ${isPink ? 'rgba(244, 114, 182, 0.16)' : 'rgba(96, 165, 250, 0.16)'} 0%, ${isPink ? 'rgba(244, 114, 182, 0.06)' : 'rgba(96, 165, 250, 0.06)'} 45%, transparent 72%)`,
            }}
          />

          <svg viewBox="0 0 280 280" className="w-full h-full relative z-10" aria-label="Kompas Arah Kiblat">
            {/* Outer Glass Ring */}
            <circle
              cx="140"
              cy="140"
              r="128"
              fill="var(--glass-bg)"
              stroke={isAligned ? accentHex : 'var(--glass-border-accent)'}
              strokeWidth={isAligned ? '3' : '1.6'}
            />
            <circle
              cx="140"
              cy="140"
              r="108"
              fill="none"
              stroke="var(--divider-color)"
              strokeWidth="1"
              strokeDasharray="3 5"
            />

            {/* Top Fixed Device Pointer */}
            <path d="M140 6 L146 18 L134 18 Z" fill={isAligned ? accentHex : 'var(--text-accent)'} />

            {/* Rotating Compass Rose */}
            <g
              style={{
                transform: `rotate(${dialRotation}deg)`,
                transformOrigin: '140px 140px',
                transition: 'transform 160ms ease-out',
              }}
            >
              {Array.from({ length: 36 }).map((_, i) => {
                const isMajor = i % 9 === 0;
                const deg = i * 10;
                return (
                  <line
                    key={deg}
                    x1="140"
                    y1={isMajor ? 22 : 26}
                    x2="140"
                    y2="34"
                    stroke={isMajor ? 'var(--text-primary)' : 'var(--text-muted)'}
                    strokeWidth={isMajor ? '2' : '1'}
                    strokeLinecap="round"
                    opacity={isMajor ? 0.85 : 0.45}
                    transform={`rotate(${deg} 140 140)`}
                  />
                );
              })}

              <text x="140" y="51" textAnchor="middle" fontSize="13" fontWeight="800" fill="var(--text-accent)">U</text>
              <text x="230" y="145" textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--text-secondary)">T</text>
              <text x="140" y="241" textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--text-secondary)">S</text>
              <text x="50" y="145" textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--text-secondary)">B</text>
            </g>

            {/* Qibla Bearing Needle */}
            <g
              style={{
                transform: `rotate(${needleRotation}deg)`,
                transformOrigin: '140px 140px',
                transition: 'transform 160ms ease-out',
              }}
            >
              <line
                x1="140"
                y1="140"
                x2="140"
                y2="46"
                stroke={accentHex}
                strokeWidth="4"
                strokeLinecap="round"
              />
              <polygon points="140,32 131,52 149,52" fill={accentHex} />
              {/* Ka'bah Symbolic Marker at tip */}
              <rect
                x="133"
                y="62"
                width="14"
                height="14"
                rx="3"
                fill="var(--text-primary)"
                stroke="#FFFFFF"
                strokeWidth="1.5"
              />
              <line x1="133" y1="67" x2="147" y2="67" stroke={accentLight} strokeWidth="2" />
            </g>

            {/* Center Pivot */}
            <circle cx="140" cy="140" r="10" fill={accentHex} stroke="#FFFFFF" strokeWidth="3" />
          </svg>
        </div>

        {/* Right Info Column (Landscape) / Stacked Below (Portrait) */}
        <div className="w-full max-w-md flex-1 flex flex-col items-center [@media(orientation:landscape)]:items-stretch md:items-stretch gap-3.5">
        {/* Location Pill (Landscape / Desktop) */}
        <button
          type="button"
          onClick={requestGps}
          className="hidden [@media(orientation:landscape)]:inline-flex md:inline-flex items-center justify-center gap-2 px-4 py-2 rounded-full glass-card text-xs font-bold cursor-pointer active:scale-95 transition-transform w-fit"
          style={{ color: 'var(--text-primary)' }}
        >
          <MapPin className="w-3.5 h-3.5 shrink-0" style={{ color: accentHex }} strokeWidth={2.2} />
          <span className="truncate max-w-[220px]">
            {activeCoords.city.split(',')[0].trim()}
          </span>
          <span className="text-[10.5px] font-semibold" style={{ color: 'var(--text-muted)' }}>
            · {distanceKm.toLocaleString('id-ID')} km ke Makkah
          </span>
        </button>

        {/* Status Readout */}
        <GlassCard elevated className="w-full p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <GlassIconBadge size="md" accent>
              <Compass className="w-5 h-5" strokeWidth={1.9} />
            </GlassIconBadge>
            <div className="flex flex-col text-left min-w-0">
              <span className="text-[11px] font-semibold" style={{ color: 'var(--text-secondary)' }}>
                Sudut Kiblat dari Utara
              </span>
              <span className="text-xl font-extrabold tabular-nums leading-tight" style={{ color: 'var(--text-primary)' }}>
                {Math.round(qiblaBearing)}° <span className="text-xs font-bold" style={{ color: 'var(--text-accent)' }}>{directionLabel(qiblaBearing)}</span>
              </span>
            </div>
          </div>

          {heading !== null && (
            <div className="text-right shrink-0">
              <span
                className="inline-flex items-center px-3 py-1 rounded-full text-[11px] font-bold"
                style={{
                  background: isAligned ? accentHex : 'var(--primary-soft)',
                  color: isAligned ? '#FFFFFF' : 'var(--text-accent)',
                }}
              >
                {isAligned ? 'Tepat Kiblat' : `${deltaAngle > 0 ? 'Putar Kanan' : 'Putar Kiri'} ${Math.abs(Math.round(deltaAngle))}°`}
              </span>
            </div>
          )}
        </GlassCard>

        {/* iOS Sensor Permission / Helper Notice */}
        {sensorStatus === 'idle' && (
          <button
            type="button"
            onClick={enableCompass}
            className="w-full py-3.5 px-5 rounded-full bg-gradient-blue-active text-white text-xs font-extrabold tracking-wide shadow-glow-blue flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98] transition-transform"
          >
            <Navigation className="w-4 h-4" strokeWidth={2.2} />
            Aktifkan Sensor Kompas Langsung
          </button>
        )}

        {(sensorStatus === 'denied' || sensorStatus === 'unsupported') && (
          <GlassCard className="w-full p-4 text-left">
            <p className="text-xs font-medium leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              Sensor kompas tidak tersedia atau belum diizinkan pada perangkat ini. Arahkan bagian atas ponsel menghadap sudut{' '}
              <strong style={{ color: 'var(--text-primary)' }}>{Math.round(qiblaBearing)}° ({directionLabel(qiblaBearing)})</strong>{' '}
              dari arah utara.
            </p>
          </GlassCard>
        )}

        <p className="text-[11px] text-center [@media(orientation:landscape)]:text-left md:text-left leading-relaxed max-w-[300px] [@media(orientation:landscape)]:max-w-none md:max-w-none" style={{ color: 'var(--text-muted)' }}>
          Jauhkan ponsel dari benda logam atau magnet saat kalibrasi, lalu gerakkan membentuk angka 8 bila arah terasa kurang stabil.
        </p>
        </div>
        </div>
      </div>
    </motion.div>
  );
}
