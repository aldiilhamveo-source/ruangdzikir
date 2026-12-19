import React, { useId } from 'react';

export interface ThemeSvgProps {
  isPink?: boolean;
  themeColor?: 'blue' | 'pink';
  isDark?: boolean;
  className?: string;
}

/**
 * Ultra-smooth pointed Islamic ogee dome path helper.
 * Centered at (cx, baseY), spanning width 2*rx and height h.
 */
function ogeeDomePath(cx: number, baseY: number, rx: number, h: number): string {
  const apexY = baseY - h;
  return [
    `M ${cx - rx} ${baseY}`,
    `C ${cx - rx * 1.02} ${baseY - h * 0.56}, ${cx - rx * 0.34} ${apexY + h * 0.24}, ${cx} ${apexY}`,
    `C ${cx + rx * 0.34} ${apexY + h * 0.24}, ${cx + rx * 1.02} ${baseY - h * 0.56}, ${cx + rx} ${baseY}`,
    'Z',
  ].join(' ');
}

/**
 * Smooth pointed Islamic arch window path (flat bottom at baseY).
 */
function pointedArchWindow(cx: number, baseY: number, halfW: number, h: number): string {
  const shoulderY = baseY - h * 0.58;
  const apexY = baseY - h;
  return [
    `M ${cx - halfW} ${baseY}`,
    `L ${cx - halfW} ${shoulderY}`,
    `C ${cx - halfW} ${apexY + h * 0.22}, ${cx - halfW * 0.3} ${apexY + h * 0.08}, ${cx} ${apexY}`,
    `C ${cx + halfW * 0.3} ${apexY + h * 0.08}, ${cx + halfW} ${apexY + h * 0.22}, ${cx + halfW} ${shoulderY}`,
    `L ${cx + halfW} ${baseY}`,
    'Z',
  ].join(' ');
}

/**
 * Smooth symmetrical 4-point concave sparkle star path.
 */
function sparkleStar(cx: number, cy: number, r: number, inner = 0.24): string {
  const k = r * inner;
  return [
    `M ${cx} ${cy - r}`,
    `Q ${cx + k * 0.45} ${cy - k * 0.45} ${cx + r} ${cy}`,
    `Q ${cx + k * 0.45} ${cy + k * 0.45} ${cx} ${cy + r}`,
    `Q ${cx - k * 0.45} ${cy + k * 0.45} ${cx - r} ${cy}`,
    `Q ${cx - k * 0.45} ${cy - k * 0.45} ${cx} ${cy - r}`,
    'Z',
  ].join(' ');
}

/**
 * Atmospheric Hero Sky: Mathematically smooth crescent moon, delicate stars,
 * multi-plane layered mosque silhouettes, soft diffused window glow, and silky horizon mist.
 * Fully scoped to all 4 themes (Light/Dark × Blue/Pink) with unique instance IDs.
 */
export const HeroMosqueSkySvg: React.FC<ThemeSvgProps> = React.memo(({
  isPink,
  themeColor,
  isDark,
  className = 'w-full h-full object-cover select-none pointer-events-none',
}) => {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const resolvedPink = isPink ?? themeColor === 'pink';

  const id = (name: string) => `${uid}_${name}`;

  const renderScene = (dark: boolean) => {
    const bodyGrad = dark ? id('bodyD') : id('bodyL');
    const backGrad = dark ? id('backD') : id('backL');
    const mistGrad = dark ? id('mistD') : id('mistL');
    const rimGrad = dark ? id('rimD') : id('rimL');
    const auraGrad = dark ? id('auraD') : id('auraL');
    const domeGlow = dark ? id('dGlowD') : id('dGlowL');
    const moonGrad = dark ? id('moonD') : id('moonL');
    const moonMask = dark ? id('moonMaskD') : id('moonMaskL');
    const minaretGrad = dark ? id('minD') : id('minL');

    return (
      <g>
        {/* Soft Moon Ambient Aura */}
        <circle cx="316" cy="56" r="82" fill={`url(#${auraGrad})`} />

        {/* Delicate Twinkling Stars */}
        <g fill="#FFFFFF">
          <path d={sparkleStar(232, 27, 6.2)} opacity={dark ? 0.85 : 0.78} />
          <path d={sparkleStar(374, 30, 5.2)} opacity={dark ? 0.78 : 0.72} />
          <path d={sparkleStar(265, 68, 3.8)} opacity={dark ? 0.62 : 0.56} />
          <path d={sparkleStar(388, 78, 3.4)} opacity={dark ? 0.55 : 0.48} />
          <circle cx="248" cy="48" r="1.25" opacity={dark ? 0.7 : 0.6} />
          <circle cx="356" cy="56" r="1.35" opacity={dark ? 0.75 : 0.62} />
          <circle cx="284" cy="24" r="1.1" opacity={dark ? 0.58 : 0.5} />
          <circle cx="212" cy="54" r="0.95" opacity={dark ? 0.45 : 0.36} />
          <circle cx="348" cy="86" r="0.95" opacity={dark ? 0.42 : 0.35} />
        </g>

        {/* Precision Masked Crescent Moon */}
        <circle
          cx="316"
          cy="56"
          r="25"
          fill={`url(#${moonGrad})`}
          mask={`url(#${moonMask})`}
        />

        {/* Ambient Horizon Glow Behind Main Dome */}
        <ellipse cx="328" cy="196" rx="108" ry="62" fill={`url(#${domeGlow})`} />

        {/* Distant Soft Cloud Ridge */}
        <path
          d="M175 178 C 198 156, 228 154, 250 168 C 272 146, 308 144, 332 162 C 356 144, 392 148, 420 168 L 420 250 L 175 250 Z"
          fill={`url(#${backGrad})`}
          opacity={dark ? 0.45 : 0.42}
        />

        {/* Far Atmospheric Mosque Layer (depth separation) */}
        <g fill={`url(#${backGrad})`} opacity={dark ? 0.62 : 0.55}>
          {/* Far left dome */}
          <path d={ogeeDomePath(252, 200, 22, 28)} />
          <rect x="228" y="198" width="48" height="44" />
          {/* Far minaret left */}
          <rect x="208" y="168" width="5.5" height="72" rx="1.5" />
          <path d={ogeeDomePath(210.75, 169, 4.2, 11)} />
          <line x1="210.75" y1="158" x2="210.75" y2="152" stroke={dark ? '#FFFFFF' : (resolvedPink ? '#FFA6C8' : '#7CB8FF')} strokeWidth="1" strokeLinecap="round" opacity="0.5" />
          {/* Far right dome */}
          <path d={ogeeDomePath(384, 198, 20, 24)} />
          <rect x="364" y="196" width="56" height="46" />
        </g>

        {/* Foreground Grand Mosque Silhouette — 100% Theme-Consistent */}
        <g>
          {/* Left Slender Minaret (no more hardcoded blue!) */}
          <g>
            <path
              d="M236.5 232 L238 159 L246 159 L247.5 232 Z"
              fill={`url(#${minaretGrad})`}
            />
            {/* Balcony Ring */}
            <rect x="235.5" y="166" width="13" height="2.4" rx="1.2" fill={`url(#${bodyGrad})`} />
            <rect x="236.5" y="158" width="11" height="2" rx="1" fill={`url(#${bodyGrad})`} />
            {/* Minaret Cupola */}
            <path d={ogeeDomePath(242, 158.5, 4.8, 13)} fill={`url(#${minaretGrad})`} />
            <line
              x1="242"
              y1="145.5"
              x2="242"
              y2="139"
              stroke={dark ? '#FFE4F0' : '#FFFFFF'}
              strokeWidth="1.05"
              strokeLinecap="round"
              opacity={dark ? 0.65 : 0.8}
            />
            <circle cx="242" cy="138" r="1.3" fill={dark ? '#FFE4F0' : '#FFFFFF'} opacity={dark ? 0.68 : 0.82} />
          </g>

          {/* Right Tall Minaret */}
          <g>
            <path
              d="M399.5 234 L401.2 146 L409.8 146 L411.5 234 Z"
              fill={`url(#${minaretGrad})`}
            />
            <rect x="398.5" y="156" width="14" height="2.6" rx="1.3" fill={`url(#${bodyGrad})`} />
            <rect x="399.8" y="145" width="11.4" height="2.1" rx="1.05" fill={`url(#${bodyGrad})`} />
            <path d={ogeeDomePath(405.5, 145.5, 5.2, 14.5)} fill={`url(#${minaretGrad})`} />
            <line
              x1="405.5"
              y1="131"
              x2="405.5"
              y2="123"
              stroke={dark ? '#FFE4F0' : '#FFFFFF'}
              strokeWidth="1.1"
              strokeLinecap="round"
              opacity={dark ? 0.7 : 0.82}
            />
            <circle cx="405.5" cy="122" r="1.4" fill={dark ? '#FFE4F0' : '#FFFFFF'} opacity={dark ? 0.75 : 0.85} />
          </g>

          {/* Side Wing Base + Main Sanctuary Base */}
          <path
            d="M222 238 L222 208 C222 203.5 225.5 200 230 200 L294 200 L294 190 C294 187.5 296 185.5 298.5 185.5 L359.5 185.5 C362 185.5 364 187.5 364 190 L364 200 L414 200 C417.5 200 420 202.5 420 206 L420 238 Z"
            fill={`url(#${bodyGrad})`}
          />

          {/* Left Secondary Dome */}
          <path d={ogeeDomePath(276, 200.5, 22, 27)} fill={`url(#${bodyGrad})`} />
          <circle cx="276" cy="171.5" r="1.6" fill="#FFFFFF" opacity={dark ? 0.48 : 0.65} />

          {/* Right Secondary Dome */}
          <path d={ogeeDomePath(379, 200.5, 19, 24)} fill={`url(#${bodyGrad})`} />
          <circle cx="379" cy="174.5" r="1.5" fill="#FFFFFF" opacity={dark ? 0.45 : 0.62} />

          {/* Grand Central Drum & Ogee Dome */}
          <rect x="296" y="182" width="66" height="8" rx="1.5" fill={`url(#${bodyGrad})`} />
          <path d={ogeeDomePath(329, 183, 34, 48)} fill={`url(#${bodyGrad})`} />

          {/* Delicate Specular Rim Light on Central Dome */}
          <path
            d="M296 182 C296.5 156, 317.5 145, 329 135 C340.5 145, 361.5 156, 362 182"
            fill="none"
            stroke={`url(#${rimGrad})`}
            strokeWidth="1.05"
            strokeLinecap="round"
          />

          {/* Crescent Finial atop Main Dome */}
          <line x1="329" y1="135.5" x2="329" y2="127" stroke="#FFFFFF" strokeWidth="1.2" strokeLinecap="round" opacity={dark ? 0.78 : 0.88} />
          <circle cx="329" cy="129.5" r="1.5" fill="#FFFFFF" opacity={dark ? 0.78 : 0.88} />
          <path
            d="M331.2 121.8 a3.4 3.4 0 1 0 1.4 5.2 a2.7 2.7 0 1 1 -1.4 -5.2 Z"
            fill="#FFFFFF"
            opacity={dark ? 0.84 : 0.92}
          />
        </g>

        {/* Soft Warm Diffused Sanctuary Light & Arched Windows */}
        <g>
          <ellipse cx="329" cy="212" rx="34" ry="22" fill={`url(#${id('winHalo')})`} opacity={dark ? 0.75 : 0.65} />
          <path d={pointedArchWindow(329, 226, 7.6, 26)} fill={`url(#${id('winWarm')})`} opacity={dark ? 0.9 : 0.85} />
          <path d={pointedArchWindow(309, 224, 4.4, 17)} fill={`url(#${id('winWarm')})`} opacity={dark ? 0.75 : 0.68} />
          <path d={pointedArchWindow(349, 224, 4.4, 17)} fill={`url(#${id('winWarm')})`} opacity={dark ? 0.75 : 0.68} />
          <path d={pointedArchWindow(276, 222, 3.8, 13.5)} fill={`url(#${id('winWarm')})`} opacity={dark ? 0.62 : 0.54} />
          <path d={pointedArchWindow(379, 222, 3.6, 13)} fill={`url(#${id('winWarm')})`} opacity={dark ? 0.6 : 0.52} />
        </g>

        {/* Silky Multi-Wave Horizon Mist Veil (seamless fade into canvas) */}
        <path
          d="M150 232 C188 214, 222 214, 250 226 C282 209, 316 209, 344 222 C372 208, 400 210, 420 220 L420 264 L150 264 Z"
          fill={`url(#${mistGrad})`}
        />
      </g>
    );
  };

  return (
    <svg
      viewBox="0 0 420 260"
      className={className}
      preserveAspectRatio="xMaxYMin slice"
      aria-hidden="true"
    >
      <defs>
        {/* Moon Masks */}
        <mask id={id('moonMaskL')}>
          <rect width="420" height="260" fill="black" />
          <circle cx="316" cy="56" r="25" fill="white" />
          <circle cx="326" cy="49" r="21.5" fill="black" />
        </mask>
        <mask id={id('moonMaskD')}>
          <rect width="420" height="260" fill="black" />
          <circle cx="316" cy="56" r="25" fill="white" />
          <circle cx="326" cy="49" r="21.5" fill="black" />
        </mask>

        {/* Moon Surface Gradients */}
        <linearGradient id={id('moonL')} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
          <stop offset="100%" stopColor={resolvedPink ? '#FFEAF4' : '#EAF4FF'} stopOpacity="0.92" />
        </linearGradient>
        <linearGradient id={id('moonD')} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.98" />
          <stop offset="100%" stopColor={resolvedPink ? '#FFD1E5' : '#CAE5FF'} stopOpacity="0.9" />
        </linearGradient>

        {/* Soft Moon Radial Auras */}
        <radialGradient id={id('auraL')} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.88" />
          <stop offset="32%" stopColor={resolvedPink ? '#FFBED8' : '#A9D6FF'} stopOpacity="0.34" />
          <stop offset="68%" stopColor={resolvedPink ? '#F682B4' : '#58A2FF'} stopOpacity="0.1" />
          <stop offset="100%" stopColor={resolvedPink ? '#F14379' : '#3484F7'} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id('auraD')} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.46" />
          <stop offset="34%" stopColor={resolvedPink ? '#F472B6' : '#54A0FF'} stopOpacity="0.22" />
          <stop offset="70%" stopColor={resolvedPink ? '#F14379' : '#3484F7'} stopOpacity="0.06" />
          <stop offset="100%" stopColor={resolvedPink ? '#F14379' : '#3484F7'} stopOpacity="0" />
        </radialGradient>

        {/* Ambient Horizon Dome Backlight */}
        <radialGradient id={id('dGlowL')} cx="50%" cy="55%" r="55%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.65" />
          <stop offset="55%" stopColor={resolvedPink ? '#FFC8E0' : '#C6E2FF'} stopOpacity="0.24" />
          <stop offset="100%" stopColor={resolvedPink ? '#FFEAF4' : '#EAF3FF'} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id('dGlowD')} cx="50%" cy="55%" r="55%">
          <stop offset="0%" stopColor={resolvedPink ? '#EC4899' : '#3B82F6'} stopOpacity="0.28" />
          <stop offset="60%" stopColor={resolvedPink ? '#701A4D' : '#1E3A8A'} stopOpacity="0.1" />
          <stop offset="100%" stopColor={resolvedPink ? '#18091B' : '#081533'} stopOpacity="0" />
        </radialGradient>

        {/* Mosque Silhouette Gradients (Light) */}
        <linearGradient id={id('bodyL')} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={resolvedPink ? '#F484B4' : '#66AEFC'} stopOpacity="0.72" />
          <stop offset="58%" stopColor={resolvedPink ? '#FFBDD8' : '#A9D2FF'} stopOpacity="0.56" />
          <stop offset="100%" stopColor={resolvedPink ? '#FFEAF4' : '#EAF3FF'} stopOpacity="0.05" />
        </linearGradient>
        <linearGradient id={id('minL')} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={resolvedPink ? '#F47DAE' : '#5EA8FA'} stopOpacity="0.68" />
          <stop offset="72%" stopColor={resolvedPink ? '#FFC3DC' : '#B7DAFF'} stopOpacity="0.46" />
          <stop offset="100%" stopColor={resolvedPink ? '#FFEAF4' : '#EAF3FF'} stopOpacity="0" />
        </linearGradient>
        <linearGradient id={id('backL')} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={resolvedPink ? '#FFAAD0' : '#94C9FF'} stopOpacity="0.44" />
          <stop offset="100%" stopColor={resolvedPink ? '#FFEAF4' : '#EAF3FF'} stopOpacity="0" />
        </linearGradient>
        <linearGradient id={id('mistL')} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={resolvedPink ? '#FFF1F8' : '#EEF6FF'} stopOpacity="0.65" />
          <stop offset="65%" stopColor={resolvedPink ? '#FFE8F4' : '#E3F0FF'} stopOpacity="0.92" />
          <stop offset="100%" stopColor={resolvedPink ? '#FFEAF5' : '#DCEBFF'} stopOpacity="0" />
        </linearGradient>
        <linearGradient id={id('rimL')} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.82" />
          <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.05" />
        </linearGradient>

        {/* Mosque Silhouette Gradients (Dark) */}
        <linearGradient id={id('bodyD')} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={resolvedPink ? '#7A2D66' : '#2859B0'} stopOpacity="0.9" />
          <stop offset="56%" stopColor={resolvedPink ? '#3A1536' : '#122C63'} stopOpacity="0.84" />
          <stop offset="100%" stopColor={resolvedPink ? '#180A1D' : '#07122B'} stopOpacity="0.05" />
        </linearGradient>
        <linearGradient id={id('minD')} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={resolvedPink ? '#732960' : '#2452A6'} stopOpacity="0.82" />
          <stop offset="72%" stopColor={resolvedPink ? '#331230' : '#102656'} stopOpacity="0.58" />
          <stop offset="100%" stopColor={resolvedPink ? '#180A1D' : '#07122B'} stopOpacity="0" />
        </linearGradient>
        <linearGradient id={id('backD')} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={resolvedPink ? '#4E1D44' : '#1C3F82'} stopOpacity="0.55" />
          <stop offset="100%" stopColor={resolvedPink ? '#180A1D' : '#07122B'} stopOpacity="0" />
        </linearGradient>
        <linearGradient id={id('mistD')} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={resolvedPink ? '#281031' : '#0E214A'} stopOpacity="0.55" />
          <stop offset="68%" stopColor={resolvedPink ? '#1B0A22' : '#081533'} stopOpacity="0.82" />
          <stop offset="100%" stopColor={resolvedPink ? '#16091A' : '#07122B'} stopOpacity="0" />
        </linearGradient>
        <linearGradient id={id('rimD')} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={resolvedPink ? '#FFD1E5' : '#AED6FF'} stopOpacity="0.5" />
          <stop offset="50%" stopColor={resolvedPink ? '#F472B6' : '#60A5FA'} stopOpacity="0.16" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>

        {/* Warm Sanctuary Window Glow (shared) */}
        <linearGradient id={id('winWarm')} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFFDF5" stopOpacity="0.96" />
          <stop offset="52%" stopColor="#FFE59E" stopOpacity="0.88" />
          <stop offset="100%" stopColor="#F5BA58" stopOpacity="0.16" />
        </linearGradient>
        <radialGradient id={id('winHalo')} cx="50%" cy="55%" r="55%">
          <stop offset="0%" stopColor="#FFEAB0" stopOpacity="0.72" />
          <stop offset="55%" stopColor="#FFC96E" stopOpacity="0.2" />
          <stop offset="100%" stopColor="#FFC96E" stopOpacity="0" />
        </radialGradient>
      </defs>

      {typeof isDark === 'boolean' ? (
        renderScene(isDark)
      ) : (
        <>
          <g className="dark:hidden">{renderScene(false)}</g>
          <g className="hidden dark:block">{renderScene(true)}</g>
        </>
      )}
    </svg>
  );
});
HeroMosqueSkySvg.displayName = 'HeroMosqueSkySvg';

/**
 * Refined Mihrab Pointed Arch Illustration for the Next Prayer Hero & Tasbih Backdrop.
 * Smooth symmetric ogee curve with generous stroke margin (never clipped), layered sky,
 * masked crescent moon, balanced mosque silhouette, warm lantern glow & silky fading base mist.
 */
export const MihrabMosqueArchSvg: React.FC<ThemeSvgProps> = React.memo(({
  isPink,
  themeColor,
  isDark,
  className = 'w-full h-full select-none',
}) => {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const resolvedPink = isPink ?? themeColor === 'pink';
  const id = (name: string) => `${uid}_${name}`;

  const archPath =
    'M 14 118 V 58 C 14 35, 34 22, 64 10 C 94 22, 114 35, 114 58 V 118 A 10 10 0 0 1 104 128 H 24 A 10 10 0 0 1 14 118 Z';
  const innerRimPath =
    'M 18 117 V 59 C 18 38.5, 36.5 26.5, 64 15.2 C 91.5 26.5, 110 38.5, 110 59 V 117 A 6.5 6.5 0 0 1 103.5 123.5 H 24.5 A 6.5 6.5 0 0 1 18 117 Z';

  const renderArchContent = (dark: boolean) => {
    const bgGrad = dark ? id('archBgD') : id('archBgL');
    const bodyGrad = dark ? id('archMosqD') : id('archMosqL');
    const rimGrad = dark ? id('archRimD') : id('archRimL');
    const haloGrad = dark ? id('archHaloD') : id('archHaloL');
    const mistGrad = dark ? id('archMistD') : id('archMistL');
    const moonMask = dark ? id('archMaskD') : id('archMaskL');

    return (
      <g>
        <g clipPath={`url(#${id('archClip')})`}>
          {/* Sky Canvas */}
          <rect x="0" y="0" width="128" height="140" fill={`url(#${bgGrad})`} />

          {/* Ambient Dome Backlight */}
          <circle cx="64" cy="76" r="46" fill={`url(#${haloGrad})`} />

          {/* Subtle Stars */}
          <g fill="#FFFFFF">
            <path d={sparkleStar(38, 46, 3.2)} opacity={dark ? 0.8 : 0.75} />
            <path d={sparkleStar(90, 50, 2.8)} opacity={dark ? 0.72 : 0.68} />
            <circle cx="48" cy="34" r="1" opacity={dark ? 0.55 : 0.5} />
            <circle cx="80" cy="36" r="1.1" opacity={dark ? 0.6 : 0.55} />
          </g>

          {/* Smooth Masked Crescent Moon */}
          <circle
            cx="64"
            cy="42"
            r="10.5"
            fill="#FFFFFF"
            opacity={dark ? 0.94 : 0.96}
            mask={`url(#${moonMask})`}
          />

          {/* Balanced Twin Flanking Minarets */}
          <g fill={`url(#${bodyGrad})`}>
            <path d="M 27.5 128 L 28.8 76 L 33.2 76 L 34.5 128 Z" />
            <rect x="27" y="75.5" width="8" height="1.8" rx="0.9" />
            <path d={ogeeDomePath(31, 75.8, 3.2, 8.5)} />

            <path d="M 93.5 128 L 94.8 76 L 99.2 76 L 100.5 128 Z" />
            <rect x="93" y="75.5" width="8" height="1.8" rx="0.9" />
            <path d={ogeeDomePath(97, 75.8, 3.2, 8.5)} />
          </g>
          <line x1="31" y1="67.5" x2="31" y2="63" stroke="#FFFFFF" strokeWidth="0.9" strokeLinecap="round" opacity="0.65" />
          <line x1="97" y1="67.5" x2="97" y2="63" stroke="#FFFFFF" strokeWidth="0.9" strokeLinecap="round" opacity="0.65" />

          {/* Side Domes & Sanctuary Walls */}
          <g fill={`url(#${bodyGrad})`}>
            <path d="M 14 130 V 104 C 14 100.5 16.8 98 20 98 H 108 C 111.2 98 114 100.5 114 104 V 130 Z" />
            <path d={ogeeDomePath(44, 98.5, 10.5, 13.5)} />
            <path d={ogeeDomePath(84, 98.5, 10.5, 13.5)} />

            {/* Grand Central Dome */}
            <rect x="47" y="88" width="34" height="12" rx="1.5" />
            <path d={ogeeDomePath(64, 89, 17.5, 25.5)} />
          </g>

          {/* Dome Top Rim Highlight & Finial */}
          <path
            d="M 47 88 C 47.5 75.5, 58 69.5, 64 63.5 C 70 69.5, 80.5 75.5, 81 88"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="0.85"
            opacity={dark ? 0.36 : 0.65}
          />
          <line x1="64" y1="63.5" x2="64" y2="57.8" stroke="#FFFFFF" strokeWidth="1" strokeLinecap="round" opacity="0.82" />
          <circle cx="64" cy="57" r="1.25" fill="#FFFFFF" opacity="0.88" />

          {/* Warm Diffused Doorway & Side Lancet Windows */}
          <ellipse cx="64" cy="113" rx="18" ry="11" fill={`url(#${id('archWinHalo')})`} opacity="0.8" />
          <path d={pointedArchWindow(64, 121, 5.2, 16.5)} fill={`url(#${id('archWin')})`} />
          <path d={pointedArchWindow(47, 119, 3.1, 11)} fill={`url(#${id('archWin')})`} opacity="0.8" />
          <path d={pointedArchWindow(81, 119, 3.1, 11)} fill={`url(#${id('archWin')})`} opacity="0.8" />

          {/* Soft Fading Base Mist */}
          <rect x="12" y="110" width="104" height="22" fill={`url(#${mistGrad})`} />
        </g>

        {/* Subtle Inner Architectural Hairline */}
        <path
          d={innerRimPath}
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="0.7"
          opacity={dark ? 0.16 : 0.45}
        />

        {/* Crisp Luminous Outer Arch Stroke (never clipped) */}
        <path
          d={archPath}
          fill="none"
          stroke={`url(#${rimGrad})`}
          strokeWidth="1.65"
          strokeLinejoin="round"
        />
      </g>
    );
  };

  return (
    <svg viewBox="0 0 128 140" className={className} aria-hidden="true">
      <defs>
        <clipPath id={id('archClip')}>
          <path d={archPath} />
        </clipPath>

        {/* Crescent Masks */}
        <mask id={id('archMaskL')}>
          <rect width="128" height="140" fill="black" />
          <circle cx="64" cy="42" r="10.5" fill="white" />
          <circle cx="68.5" cy="39" r="9" fill="black" />
        </mask>
        <mask id={id('archMaskD')}>
          <rect width="128" height="140" fill="black" />
          <circle cx="64" cy="42" r="10.5" fill="white" />
          <circle cx="68.5" cy="39" r="9" fill="black" />
        </mask>

        {/* Light Theme Gradients */}
        <linearGradient id={id('archBgL')} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={resolvedPink ? '#FFB8D6' : '#B9DCFF'} stopOpacity="0.88" />
          <stop offset="56%" stopColor={resolvedPink ? '#FFE1EF' : '#E3F0FF'} stopOpacity="0.9" />
          <stop offset="100%" stopColor={resolvedPink ? '#FFF7FB' : '#F6FAFF'} stopOpacity="0.95" />
        </linearGradient>
        <linearGradient id={id('archMosqL')} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={resolvedPink ? '#EC5B93' : '#4390F6'} stopOpacity="0.82" />
          <stop offset="68%" stopColor={resolvedPink ? '#F69AC0' : '#85BCFC'} stopOpacity="0.68" />
          <stop offset="100%" stopColor={resolvedPink ? '#FFD8E9' : '#CBE4FF'} stopOpacity="0.52" />
        </linearGradient>
        <radialGradient id={id('archHaloL')} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.72" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={id('archMistL')} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={resolvedPink ? '#FFF3F9' : '#F4F9FF'} stopOpacity="0" />
          <stop offset="100%" stopColor={resolvedPink ? '#FFF7FB' : '#F8FBFF'} stopOpacity="0.86" />
        </linearGradient>
        <linearGradient id={id('archRimL')} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={resolvedPink ? '#F472B6' : '#65B0FF'} stopOpacity="0.92" />
          <stop offset="55%" stopColor={resolvedPink ? '#F9A8D4' : '#96CCFF'} stopOpacity="0.55" />
          <stop offset="100%" stopColor={resolvedPink ? '#F14379' : '#3484F7'} stopOpacity="0.26" />
        </linearGradient>

        {/* Dark Theme Gradients */}
        <linearGradient id={id('archBgD')} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={resolvedPink ? '#5A204E' : '#1E4A96'} stopOpacity="0.92" />
          <stop offset="58%" stopColor={resolvedPink ? '#2D1030' : '#10285C'} stopOpacity="0.92" />
          <stop offset="100%" stopColor={resolvedPink ? '#18091E' : '#081635'} stopOpacity="0.96" />
        </linearGradient>
        <linearGradient id={id('archMosqD')} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={resolvedPink ? '#9E3777' : '#2C63C4'} stopOpacity="0.92" />
          <stop offset="72%" stopColor={resolvedPink ? '#4E1A49' : '#153270'} stopOpacity="0.9" />
          <stop offset="100%" stopColor={resolvedPink ? '#240C29' : '#0B1D48'} stopOpacity="0.85" />
        </linearGradient>
        <radialGradient id={id('archHaloD')} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={resolvedPink ? '#F472B6' : '#60A5FA'} stopOpacity="0.34" />
          <stop offset="100%" stopColor={resolvedPink ? '#F472B6' : '#60A5FA'} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={id('archMistD')} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={resolvedPink ? '#1D0C24' : '#0B1B42'} stopOpacity="0" />
          <stop offset="100%" stopColor={resolvedPink ? '#18091E' : '#081635'} stopOpacity="0.72" />
        </linearGradient>
        <linearGradient id={id('archRimD')} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={resolvedPink ? '#FF9AC3' : '#85C4FF'} stopOpacity="0.88" />
          <stop offset="55%" stopColor={resolvedPink ? '#F472B6' : '#4A99FF'} stopOpacity="0.45" />
          <stop offset="100%" stopColor={resolvedPink ? '#F14379' : '#3484F7'} stopOpacity="0.18" />
        </linearGradient>

        {/* Warm Arch Light */}
        <linearGradient id={id('archWin')} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFFDF5" stopOpacity="0.98" />
          <stop offset="55%" stopColor="#FFE49C" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#F5BA58" stopOpacity="0.28" />
        </linearGradient>
        <radialGradient id={id('archWinHalo')} cx="50%" cy="55%" r="55%">
          <stop offset="0%" stopColor="#FFE9A8" stopOpacity="0.7" />
          <stop offset="100%" stopColor="#FFC96E" stopOpacity="0" />
        </radialGradient>
      </defs>

      {typeof isDark === 'boolean' ? (
        renderArchContent(isDark)
      ) : (
        <>
          <g className="dark:hidden">{renderArchContent(false)}</g>
          <g className="hidden dark:block">{renderArchContent(true)}</g>
        </>
      )}
    </svg>
  );
});
MihrabMosqueArchSvg.displayName = 'MihrabMosqueArchSvg';

/**
 * Crisp, Balanced Mosque Icon for Prayer Header Badge & Floating Center Orb.
 * Smooth curves with clean negative-space arched doorway and distinct flanking minarets.
 */
export const MosqueIconSvg: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    {/* Subtle Finial */}
    <path
      d="M12 2.25v1.6"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
    {/* Smooth Main Dome & Sanctuary Body with Arched Doorway Cutout */}
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      fill="currentColor"
      d="M12 3.7C9.6 5.25 7.2 7.2 7.2 10.2V11.3H6.5C6.06 11.3 5.7 11.66 5.7 12.1V20.2C5.7 20.64 6.06 21 6.5 21H17.5C17.94 21 18.3 20.64 18.3 20.2V12.1C18.3 11.66 17.94 11.3 17.5 11.3H16.8V10.2C16.8 7.2 14.4 5.25 12 3.7ZM9.8 21V16.65C9.8 15.15 10.9 14.2 12 13.5C13.1 14.2 14.2 15.15 14.2 16.65V21H9.8Z"
    />
    {/* Left Slender Minaret */}
    <path
      fill="currentColor"
      d="M3.1 7.2C2.35 8.2 2.05 9.1 2.05 9.85V20.2C2.05 20.64 2.41 21 2.85 21H3.65C4.09 21 4.45 20.64 4.45 20.2V9.85C4.45 9.1 4.15 8.2 3.4 7.2L3.25 7L3.1 7.2Z"
    />
    {/* Right Slender Minaret */}
    <path
      fill="currentColor"
      d="M20.6 7.2C19.85 8.2 19.55 9.1 19.55 9.85V20.2C19.55 20.64 19.91 21 20.35 21H21.15C21.59 21 21.95 20.64 21.95 20.2V9.85C21.95 9.1 21.65 8.2 20.9 7.2L20.75 7L20.6 7.2Z"
    />
  </svg>
);

/**
 * Refined Geometric 8-Point Islamic Star (Rub el Hizb) — Mathematically Centered.
 */
export const RubElHizbIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.75"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <rect x="5.75" y="5.75" width="12.5" height="12.5" rx="1.8" />
    <rect x="5.75" y="5.75" width="12.5" height="12.5" rx="1.8" transform="rotate(45 12 12)" />
    <circle cx="12" cy="12" r="2" fill="currentColor" stroke="none" />
  </svg>
);

/**
 * Symmetrical 8-Bead Tasbih Strand Icon (clean geometry, exact trig placement).
 */
export const TasbihBeadsIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.65"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <circle cx="12" cy="9.5" r="6" strokeDasharray="1 0" opacity="0.25" />
    {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
      const rad = ((deg - 90) * Math.PI) / 180;
      const cx = +(12 + 6 * Math.cos(rad)).toFixed(2);
      const cy = +(9.5 + 6 * Math.sin(rad)).toFixed(2);
      return <circle key={deg} cx={cx} cy={cy} r="1.35" fill="currentColor" stroke="none" />;
    })}
    <path d="M12 16.5v3.2" />
    <path d="M10.2 21.2l1.8-1.5 1.8 1.5" />
  </svg>
);

/**
 * Crisp, Optical-Balanced Prayer Horizon Icons (Subuh, Dzuhur, Ashar, Maghrib, Isya)
 * Unified stroke weight (1.75), rounded joins/caps, and unmistakable natural symbolism.
 */
export const PrayerHorizonIcon: React.FC<{
  type: 'subuh' | 'dzuhur' | 'ashar' | 'maghrib' | 'isya';
  className?: string;
}> = ({ type, className = 'w-5 h-5' }) => {
  switch (type) {
    case 'subuh':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 3.5v2" />
          <path d="M6.2 7.2l1.3 1.3" />
          <path d="M17.8 7.2l-1.3 1.3" />
          <path d="M8 14.5a4 4 0 0 1 8 0" fill="currentColor" fillOpacity="0.18" />
          <path d="M3.5 14.5h17" />
          <path d="M7.5 18.2h9" opacity="0.65" />
          <path d="M10.5 7l1.5-1.5L13.5 7" opacity="0.85" />
        </svg>
      );
    case 'dzuhur':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="4" fill="currentColor" fillOpacity="0.18" />
          <path d="M12 3v2M12 19v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M3 12h2M19 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </svg>
      );
    case 'ashar':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M15 4v1.5M19.6 6.2l-1 1M21 10.5h-1.5" opacity="0.8" />
          <path d="M17.8 12.1a3.4 3.4 0 0 0-5.4-3.7" />
          <path
            d="M6.8 18.5h9.8a2.9 2.9 0 0 0 .5-5.76 4.15 4.15 0 0 0-8-1.02A3.3 3.3 0 0 0 6.8 18.5Z"
            fill="currentColor"
            fillOpacity="0.14"
          />
        </svg>
      );
    case 'maghrib':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 4.5v2" />
          <path d="M6.2 8.2l1.3 1.3" />
          <path d="M17.8 8.2l-1.3 1.3" />
          <path d="M8 15.5a4 4 0 0 1 8 0" fill="currentColor" fillOpacity="0.2" />
          <path d="M3.5 15.5h17" />
          <path d="M7.5 19h9" opacity="0.6" />
          <path d="M10.5 6.8L12 8.3l1.5-1.5" opacity="0.85" />
        </svg>
      );
    case 'isya':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path
            d="M20.2 14.6A8.1 8.1 0 0 1 9.4 3.8a8.4 8.4 0 1 0 10.8 10.8Z"
            fill="currentColor"
            fillOpacity="0.16"
          />
          <path d="M17 5.2v2.4M15.8 6.4h2.4" />
          <circle cx="19.5" cy="9.5" r="0.65" fill="currentColor" stroke="none" />
        </svg>
      );
  }
};
