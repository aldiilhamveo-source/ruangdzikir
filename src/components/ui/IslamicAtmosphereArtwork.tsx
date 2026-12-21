import React, { useId } from 'react';

export type TimeOfDay = 'pagi' | 'siang' | 'sore' | 'malam';

export function getTimeOfDay(date: Date = new Date()): TimeOfDay {
  const hour = date.getHours();
  if (hour >= 3 && hour < 10) return 'pagi';
  if (hour >= 10 && hour < 15) return 'siang';
  if (hour >= 15 && hour < 18) return 'sore';
  return 'malam';
}

export interface ThemeSvgProps {
  isPink?: boolean;
  themeColor?: 'blue' | 'pink';
  isDark?: boolean;
  timeOfDay?: TimeOfDay;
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
 * Smooth symmetrical curved bird silhouette (wings outstretched gently).
 */
const BIRD_WING_PATH =
  'M -12 2.5 C -7.5 -4.2, -2.8 -3.6, 0 0.8 C 2.8 -3.6, 7.5 -4.2, 12 2.5 C 7.2 -0.9, 3.1 -0.6, 0 2.6 C -3.1 -0.6, -7.2 -0.9, -12 2.5 Z';

/**
 * Dual shoulder-hinged wing silhouettes so each wing flaps naturally around (0, 0)
 * instead of flipping the entire bird body upside down.
 */
const BIRD_LEFT_WING_PATH =
  'M 0 0.8 C -2.8 -3.8, -7.8 -4.4, -12.6 1.2 C -7.4 -1.1, -3.2 -0.5, 0 2.4 Z';
const BIRD_RIGHT_WING_PATH =
  'M 0 0.8 C 2.8 -3.8, 7.8 -4.4, 12.6 1.2 C 7.4 -1.1, 3.2 -0.5, 0 2.4 Z';

/**
 * Smooth sculpted organic leaf path with delicate natural taper.
 */
const LEAF_PATH =
  'M 0 -7 C 4.8 -4.4, 5.2 2.2, 0 7.2 C -5.2 2.2, -4.8 -4.4, 0 -7 Z';

/**
 * Mathematically balanced waxing crescent moon path centered at (0, 0).
 * Outer radius 20, inner cutout radius 17.2 offset by +7.8 on X.
 */
const CRESCENT_MOON_PATH =
  'M 10.58 -16.97 A 20 20 0 1 0 10.58 16.97 A 17.2 17.2 0 1 1 10.58 -16.97 Z';

/**
 * Atmospheric Hero Sky: Dynamic smooth time-of-day sky animation
 * (pagi: flying birds, siang: drifting clouds, sore: falling leaves, malam: crescent moon & twinkling stars),
 * multi-plane layered mosque silhouettes, soft diffused window glow, and silky horizon mist.
 * Fully scoped to all 4 themes (Light/Dark × Blue/Pink) with unique instance IDs.
 */
export const HeroMosqueSkySvg: React.FC<ThemeSvgProps> = React.memo(({
  isPink,
  themeColor,
  isDark,
  timeOfDay,
  className = 'w-full h-full object-cover select-none pointer-events-none',
}) => {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const resolvedPink = isPink ?? themeColor === 'pink';
  const period: TimeOfDay = timeOfDay ?? getTimeOfDay();

  const id = (name: string) => `${uid}_${name}`;

  const renderSkyElements = (dark: boolean) => {
    const auraGrad = dark ? id('auraD') : id('auraL');
    const birdColor = dark
      ? (resolvedPink ? '#FFE6F2' : '#EBF5FF')
      : (resolvedPink ? '#C94D7F' : '#2E6EC4');
    const cloudFill = dark ? id('cloudD') : id('cloudL');
    const leafColors = dark
      ? (resolvedPink
          ? ['#F472B6', '#FF9FC6', '#FFC2DC', '#FFE3F0']
          : ['#60A5FA', '#8FC6FF', '#BBD9FF', '#E3F2FF'])
      : (resolvedPink
          ? ['#EC4899', '#F472B6', '#F9A8D4', '#DB3C74']
          : ['#3484F7', '#5AA3FF', '#85C0FF', '#286EE0']);

    if (period === 'pagi') {
      const birds = [
        { y: 58, scale: 0.96, opacity: dark ? 0.74 : 0.64, dur: '16.5s', delay: '-2.2s', flap: '1.18s' },
        { y: 39, scale: 0.72, opacity: dark ? 0.58 : 0.5, dur: '19.4s', delay: '-8.5s', flap: '1.04s' },
        { y: 79, scale: 0.84, opacity: dark ? 0.66 : 0.56, dur: '15.2s', delay: '-5.4s', flap: '1.28s' },
        { y: 49, scale: 0.56, opacity: dark ? 0.46 : 0.38, dur: '22.0s', delay: '-13.4s', flap: '0.96s' },
        { y: 94, scale: 0.68, opacity: dark ? 0.5 : 0.42, dur: '18.2s', delay: '-11.0s', flap: '1.12s' },
      ];

      return (
        <g>
          {/* Soft Morning Horizon Sun Bloom */}
          <circle cx="320" cy="64" r="88" fill={`url(#${auraGrad})`} />
          <circle cx="320" cy="64" r="24" fill="#FFFFFF" opacity={dark ? 0.24 : 0.55} />

          {/* Graceful Soaring Birds with Natural Hinged Wing Flaps */}
          {birds.map((bird, idx) => (
            <g key={idx} transform={`translate(190, ${bird.y})`}>
              <g
                className="sky-bird-glide"
                style={{
                  animationDuration: bird.dur,
                  animationDelay: bird.delay,
                  ['--bird-opacity' as string]: bird.opacity,
                }}
              >
                <g transform={`scale(${bird.scale})`}>
                  <path
                    d={BIRD_LEFT_WING_PATH}
                    fill={birdColor}
                    className="sky-bird-wing-left"
                    style={{
                      animationDuration: bird.flap,
                      animationDelay: `${idx * -0.27}s`,
                    }}
                  />
                  <path
                    d={BIRD_RIGHT_WING_PATH}
                    fill={birdColor}
                    className="sky-bird-wing-right"
                    style={{
                      animationDuration: bird.flap,
                      animationDelay: `${idx * -0.27}s`,
                    }}
                  />
                  <ellipse cx="0" cy="1.5" rx="1.6" ry="0.95" fill={birdColor} />
                </g>
              </g>
            </g>
          ))}
        </g>
      );
    }

    if (period === 'siang') {
      const clouds = [
        {
          y: 34,
          d: 'M -34 10 C -34 3.5, -27.5 -1, -20 -0.5 C -16.5 -9.5, -4 -12.5, 4.5 -6.5 C 10.5 -10.5, 20.5 -8.5, 23 -1.2 C 29.5 -0.8, 35 3.8, 35 10 Z',
          opacity: dark ? 0.42 : 0.86,
          dur: '24s',
          delay: '-6s',
          scale: 1.08,
        },
        {
          y: 68,
          d: 'M -28 8 C -28 2.8, -22.5 -1, -16 -0.4 C -12.5 -7.5, -2.5 -9.5, 4.5 -4.5 C 9.5 -7.8, 17.5 -6.2, 20 0 C 25.5 0.4, 30 3.8, 30 8 Z',
          opacity: dark ? 0.34 : 0.76,
          dur: '29s',
          delay: '-18s',
          scale: 0.94,
        },
        {
          y: 48,
          d: 'M -22 6.5 C -22 2.2, -17.5 -0.8, -12.5 -0.2 C -9.5 -6, -1.5 -7.5, 3.8 -3.5 C 8 -6, 14 -4.8, 15.8 0 C 20.2 0.2, 23.5 3, 23.5 6.5 Z',
          opacity: dark ? 0.28 : 0.68,
          dur: '20s',
          delay: '-11s',
          scale: 0.8,
        },
        {
          y: 94,
          d: 'M -30 7.5 C -30 2.5, -24 -0.8, -17.5 -0.2 C -13.5 -6.8, -3 -8.2, 4.5 -4 C 9.5 -7, 18.5 -5.8, 21.5 0 C 27 0.4, 31.5 3.6, 31.5 7.5 Z',
          opacity: dark ? 0.26 : 0.62,
          dur: '26s',
          delay: '-3s',
          scale: 0.88,
        },
      ];

      return (
        <g>
          {/* Soft Sunlit Midday Bloom */}
          <circle cx="322" cy="54" r="90" fill={`url(#${auraGrad})`} />

          {/* Smooth Drifting Layered Clouds */}
          {clouds.map((cloud, idx) => (
            <g key={idx} transform={`translate(185, ${cloud.y})`}>
              <g
                className="sky-cloud-drift"
                style={{
                  animationDuration: cloud.dur,
                  animationDelay: cloud.delay,
                  ['--cloud-opacity' as string]: cloud.opacity,
                }}
              >
                <path
                  d={cloud.d}
                  fill={`url(#${cloudFill})`}
                  transform={`scale(${cloud.scale})`}
                />
              </g>
            </g>
          ))}
        </g>
      );
    }

    if (period === 'sore') {
      const leaves = [
        { x: 242, scale: 0.92, opacity: dark ? 0.72 : 0.74, dur: '11.4s', delay: '-1.5s', color: leafColors[0] },
        { x: 288, scale: 0.76, opacity: dark ? 0.64 : 0.66, dur: '13.2s', delay: '-5.8s', color: leafColors[1] },
        { x: 332, scale: 1.04, opacity: dark ? 0.76 : 0.78, dur: '10.6s', delay: '-3.4s', color: leafColors[2] },
        { x: 368, scale: 0.82, opacity: dark ? 0.66 : 0.68, dur: '14.5s', delay: '-9.1s', color: leafColors[3] },
        { x: 396, scale: 0.7, opacity: dark ? 0.56 : 0.58, dur: '12.4s', delay: '-6.9s', color: leafColors[0] },
        { x: 266, scale: 0.66, opacity: dark ? 0.54 : 0.56, dur: '15.2s', delay: '-11.6s', color: leafColors[3] },
        { x: 312, scale: 0.84, opacity: dark ? 0.68 : 0.7, dur: '12.0s', delay: '-8.2s', color: leafColors[1] },
      ];

      return (
        <g>
          {/* Warm Soft Dusk Halo */}
          <circle cx="322" cy="64" r="96" fill={`url(#${id(dark ? 'duskAuraD' : 'duskAuraL')})`} />

          {/* Smooth Falling Leaves */}
          {leaves.map((leaf, idx) => (
            <g key={idx} transform={`translate(${leaf.x}, 0)`}>
              <g
                className="sky-leaf-fall"
                style={{
                  animationDuration: leaf.dur,
                  animationDelay: leaf.delay,
                  ['--leaf-opacity' as string]: leaf.opacity,
                }}
              >
                <g transform={`scale(${leaf.scale})`}>
                  <path d={LEAF_PATH} fill={leaf.color} />
                  <path
                    d="M 0 -5.6 L 0 5.6"
                    stroke="#FFFFFF"
                    strokeWidth="0.7"
                    strokeLinecap="round"
                    opacity="0.55"
                  />
                </g>
              </g>
            </g>
          ))}
        </g>
      );
    }

    // period === 'malam' — Serene Crescent Moon & Twinkling Starfield
    const moonFill = dark ? id('moonFillD') : id('moonFillL');
    const moonHalo = dark ? id('moonHaloD') : id('moonHaloL');
    const moonStroke = dark
      ? 'rgba(255, 252, 238, 0.45)'
      : (resolvedPink ? 'rgba(219, 60, 116, 0.24)' : 'rgba(40, 110, 224, 0.24)');

    const sparkleStars = [
      { cx: 230, cy: 30, r: 6.4, dur: '3.4s', delay: '-0.5s', min: 0.25, max: dark ? 0.96 : 0.9 },
      { cx: 276, cy: 42, r: 5.0, dur: '4.3s', delay: '-1.6s', min: 0.22, max: dark ? 0.9 : 0.84 },
      { cx: 339, cy: 49, r: 5.4, dur: '3.8s', delay: '-1.9s', min: 0.34, max: dark ? 1 : 0.95 },
      { cx: 378, cy: 29, r: 6.0, dur: '3.1s', delay: '-2.6s', min: 0.22, max: dark ? 0.92 : 0.85 },
      { cx: 268, cy: 78, r: 4.8, dur: '4.6s', delay: '-1.1s', min: 0.2, max: dark ? 0.86 : 0.8 },
      { cx: 360, cy: 86, r: 4.6, dur: '3.7s', delay: '-3.0s', min: 0.22, max: dark ? 0.84 : 0.78 },
      { cx: 394, cy: 68, r: 3.9, dur: '2.9s', delay: '-0.8s', min: 0.18, max: dark ? 0.8 : 0.72 },
    ];
    const dotStars = [
      { cx: 248, cy: 52, r: 1.5, dur: '2.8s', delay: '-1.4s' },
      { cx: 290, cy: 22, r: 1.35, dur: '3.9s', delay: '-0.6s' },
      { cx: 356, cy: 34, r: 1.55, dur: '3.2s', delay: '-2.1s' },
      { cx: 370, cy: 60, r: 1.25, dur: '4.4s', delay: '-3.2s' },
      { cx: 212, cy: 58, r: 1.2, dur: '3.6s', delay: '-1.0s' },
      { cx: 254, cy: 92, r: 1.15, dur: '4.2s', delay: '-2.7s' },
      { cx: 296, cy: 90, r: 1.4, dur: '3.0s', delay: '-0.3s' },
      { cx: 336, cy: 102, r: 1.1, dur: '4.8s', delay: '-3.8s' },
      { cx: 386, cy: 98, r: 1.25, dur: '3.5s', delay: '-1.7s' },
      { cx: 404, cy: 40, r: 1.1, dur: '2.7s', delay: '-2.3s' },
    ];

    return (
      <g>
        {/* Serene Nocturnal Ambient Glow */}
        <circle cx="324" cy="56" r="96" fill={`url(#${auraGrad})`} />

        {/* Soft Luminous Moon Halo */}
        <circle
          cx="324"
          cy="56"
          r="46"
          fill={`url(#${moonHalo})`}
          className="sky-moon-glow"
        />

        {/* Crescent Moon (Bulan Sabit) */}
        <g transform="translate(324, 56) rotate(-20) scale(1.12)">
          <path
            d={CRESCENT_MOON_PATH}
            fill="#FFFDF5"
            opacity={dark ? 0.26 : 0.24}
            transform="scale(1.1)"
          />
          <path
            d={CRESCENT_MOON_PATH}
            fill={`url(#${moonFill})`}
            stroke={moonStroke}
            strokeWidth={dark ? 0.45 : 0.65}
          />
        </g>

        {/* Gently Twinkling Sparkle Stars */}
        <g fill="#FFFFFF">
          {sparkleStars.map((star, idx) => (
            <path
              key={`s-${idx}`}
              d={sparkleStar(star.cx, star.cy, star.r)}
              className="sky-star-twinkle"
              style={{
                animationDuration: star.dur,
                animationDelay: star.delay,
                ['--star-min' as string]: star.min,
                ['--star-max' as string]: star.max,
              }}
            />
          ))}
          {dotStars.map((dot, idx) => (
            <circle
              key={`d-${idx}`}
              cx={dot.cx}
              cy={dot.cy}
              r={dot.r}
              className="sky-star-twinkle"
              style={{
                animationDuration: dot.dur,
                animationDelay: dot.delay,
                ['--star-min' as string]: dark ? 0.16 : 0.2,
                ['--star-max' as string]: dark ? 0.88 : 0.82,
              }}
            />
          ))}
        </g>
      </g>
    );
  };

  const renderScene = (dark: boolean) => {
    const bodyGrad = dark ? id('bodyD') : id('bodyL');
    const backGrad = dark ? id('backD') : id('backL');
    const mistGrad = dark ? id('mistD') : id('mistL');
    const rimGrad = dark ? id('rimD') : id('rimL');
    const domeGlow = dark ? id('dGlowD') : id('dGlowL');
    const minaretGrad = dark ? id('minD') : id('minL');

    return (
      <g>
        {/* Dynamic Animated Time-of-Day Sky */}
        {renderSkyElements(dark)}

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
        {/* Soft Translucent Cloud Gradients */}
        <linearGradient id={id('cloudL')} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.96" />
          <stop offset="68%" stopColor={resolvedPink ? '#FFF1F7' : '#EFF7FF'} stopOpacity="0.82" />
          <stop offset="100%" stopColor={resolvedPink ? '#FFD8E9' : '#D5E9FF'} stopOpacity="0.28" />
        </linearGradient>
        <linearGradient id={id('cloudD')} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={resolvedPink ? '#FFE1F0' : '#DCEEFF'} stopOpacity="0.62" />
          <stop offset="72%" stopColor={resolvedPink ? '#8E3E72' : '#2C5AA8'} stopOpacity="0.32" />
          <stop offset="100%" stopColor={resolvedPink ? '#3B1434' : '#10244E'} stopOpacity="0.06" />
        </linearGradient>

        {/* Theme-Matched Afternoon Aura Gradients */}
        <radialGradient id={id('duskAuraL')} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.86" />
          <stop offset="36%" stopColor={resolvedPink ? '#FFBED8' : '#A9D6FF'} stopOpacity="0.38" />
          <stop offset="70%" stopColor={resolvedPink ? '#F472B6' : '#58A2FF'} stopOpacity="0.14" />
          <stop offset="100%" stopColor={resolvedPink ? '#F14379' : '#3484F7'} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id('duskAuraD')} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={resolvedPink ? '#FFC2DC' : '#BBD9FF'} stopOpacity="0.36" />
          <stop offset="40%" stopColor={resolvedPink ? '#F472B6' : '#54A0FF'} stopOpacity="0.22" />
          <stop offset="72%" stopColor={resolvedPink ? '#9D2B6B' : '#1E3A8A'} stopOpacity="0.08" />
          <stop offset="100%" stopColor={resolvedPink ? '#18091B' : '#081533'} stopOpacity="0" />
        </radialGradient>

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

        {/* Crescent Moon Surface & Halo Gradients */}
        <linearGradient id={id('moonFillL')} x1="15%" y1="5%" x2="85%" y2="95%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
          <stop offset="56%" stopColor="#FFF7DF" stopOpacity="0.98" />
          <stop offset="100%" stopColor="#FFE5A8" stopOpacity="0.95" />
        </linearGradient>
        <linearGradient id={id('moonFillD')} x1="15%" y1="5%" x2="85%" y2="95%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
          <stop offset="52%" stopColor="#FFF5D6" stopOpacity="0.98" />
          <stop offset="100%" stopColor="#FFDFA0" stopOpacity="0.94" />
        </linearGradient>
        <radialGradient id={id('moonHaloL')} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.72" />
          <stop offset="38%" stopColor={resolvedPink ? '#F472B6' : '#58A2FF'} stopOpacity="0.24" />
          <stop offset="72%" stopColor={resolvedPink ? '#F14379' : '#3484F7'} stopOpacity="0.07" />
          <stop offset="100%" stopColor={resolvedPink ? '#F14379' : '#3484F7'} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id('moonHaloD')} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFF8DE" stopOpacity="0.42" />
          <stop offset="40%" stopColor={resolvedPink ? '#FFC2DC' : '#93C5FD'} stopOpacity="0.18" />
          <stop offset="74%" stopColor={resolvedPink ? '#F472B6' : '#3B82F6'} stopOpacity="0.05" />
          <stop offset="100%" stopColor={resolvedPink ? '#18091B' : '#081533'} stopOpacity="0" />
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
 * static time-of-day sky composition, balanced mosque silhouette, warm lantern glow & silky base mist.
 */
export const MihrabMosqueArchSvg: React.FC<ThemeSvgProps> = React.memo(({
  isPink,
  themeColor,
  isDark,
  timeOfDay,
  className = 'w-full h-full select-none',
}) => {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const resolvedPink = isPink ?? themeColor === 'pink';
  const period: TimeOfDay = timeOfDay ?? getTimeOfDay();
  const id = (name: string) => `${uid}_${name}`;

  const archPath =
    'M 14 118 V 58 C 14 35, 34 22, 64 10 C 94 22, 114 35, 114 58 V 118 A 10 10 0 0 1 104 128 H 24 A 10 10 0 0 1 14 118 Z';
  const innerRimPath =
    'M 18 117 V 59 C 18 38.5, 36.5 26.5, 64 15.2 C 91.5 26.5, 110 38.5, 110 59 V 117 A 6.5 6.5 0 0 1 103.5 123.5 H 24.5 A 6.5 6.5 0 0 1 18 117 Z';

  const renderArchSky = (dark: boolean) => {
    const birdFill = dark
      ? (resolvedPink ? '#FFE6F2' : '#EBF5FF')
      : (resolvedPink ? '#C94D7F' : '#2E6EC4');

    if (period === 'pagi') {
      return (
        <g>
          <circle cx="64" cy="40" r="10" fill="#FFFFFF" opacity={dark ? 0.2 : 0.48} />
          <g transform="translate(46, 44) scale(0.42)" opacity={dark ? 0.72 : 0.68}>
            <path d={BIRD_WING_PATH} fill={birdFill} />
          </g>
          <g transform="translate(76, 36) scale(0.32)" opacity={dark ? 0.56 : 0.54}>
            <path d={BIRD_WING_PATH} fill={birdFill} />
          </g>
          <g transform="translate(86, 48) scale(0.36)" opacity={dark ? 0.62 : 0.58}>
            <path d={BIRD_WING_PATH} fill={birdFill} />
          </g>
        </g>
      );
    }

    if (period === 'siang') {
      return (
        <g>
          <g transform="translate(46, 39)" opacity={dark ? 0.38 : 0.84}>
            <path
              d="M -12 3.5 C -12 1, -9.5 -0.5, -6.8 -0.2 C -5.2 -3.4, -1 -4.2, 2 -2 C 4.2 -3.4, 7.6 -2.6, 8.6 0 C 11 0.1, 13 1.5, 13 3.5 Z"
              fill="#FFFFFF"
            />
          </g>
          <g transform="translate(84, 50)" opacity={dark ? 0.28 : 0.72}>
            <path
              d="M -10 2.8 C -10 0.8, -8 -0.4, -5.6 -0.1 C -4.2 -2.8, -0.8 -3.4, 1.8 -1.6 C 3.5 -2.8, 6.2 -2.1, 7 0 C 9 0.1, 10.5 1.2, 10.5 2.8 Z"
              fill="#FFFFFF"
            />
          </g>
        </g>
      );
    }

    if (period === 'sore') {
      const haloGrad = dark ? id('archHaloD') : id('archHaloL');
      return (
        <g>
          <circle
            cx="64"
            cy="46"
            r="26"
            fill={`url(#${haloGrad})`}
            opacity={dark ? 0.92 : 0.85}
          />
        </g>
      );
    }

    // period === 'malam' — Crescent Moon & Stars inside Mihrab Arch
    const archMoonFill = dark ? id('archMoonD') : id('archMoonL');
    const archMoonHalo = dark ? id('archMoonHaloD') : id('archMoonHaloL');
    const archMoonStroke = dark
      ? 'rgba(255, 252, 238, 0.4)'
      : (resolvedPink ? 'rgba(219, 60, 116, 0.25)' : 'rgba(40, 110, 224, 0.25)');

    return (
      <g>
        <circle cx="63" cy="37" r="22" fill={`url(#${archMoonHalo})`} />
        <g transform="translate(63, 37) rotate(-20) scale(0.46)">
          <path
            d={CRESCENT_MOON_PATH}
            fill="#FFFDF5"
            opacity={dark ? 0.26 : 0.22}
            transform="scale(1.12)"
          />
          <path
            d={CRESCENT_MOON_PATH}
            fill={`url(#${archMoonFill})`}
            stroke={archMoonStroke}
            strokeWidth={dark ? 0.8 : 1.05}
          />
        </g>
        <g fill="#FFFFFF">
          <path d={sparkleStar(70, 34, 2.5)} opacity={dark ? 0.96 : 0.9} />
          <path d={sparkleStar(39, 46, 3.2)} opacity={dark ? 0.84 : 0.78} />
          <path d={sparkleStar(89, 46, 3.0)} opacity={dark ? 0.8 : 0.74} />
          <circle cx="47" cy="29" r="1.1" opacity="0.65" />
          <circle cx="81" cy="29" r="1.1" opacity="0.65" />
        </g>
      </g>
    );
  };

  const renderArchContent = (dark: boolean) => {
    const bgGrad = dark ? id('archBgD') : id('archBgL');
    const bodyGrad = dark ? id('archMosqD') : id('archMosqL');
    const rimGrad = dark ? id('archRimD') : id('archRimL');
    const haloGrad = dark ? id('archHaloD') : id('archHaloL');
    const mistGrad = dark ? id('archMistD') : id('archMistL');

    return (
      <g>
        <g clipPath={`url(#${id('archClip')})`}>
          {/* Sky Canvas */}
          <rect x="0" y="0" width="128" height="140" fill={`url(#${bgGrad})`} />

          {/* Ambient Dome Backlight */}
          <circle cx="64" cy="76" r="46" fill={`url(#${haloGrad})`} />

          {/* Static Time-of-Day Arch Sky */}
          {renderArchSky(dark)}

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

        {/* Arch Crescent Moon Gradients */}
        <linearGradient id={id('archMoonL')} x1="15%" y1="5%" x2="85%" y2="95%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
          <stop offset="56%" stopColor="#FFF7DF" stopOpacity="0.98" />
          <stop offset="100%" stopColor="#FFE5A8" stopOpacity="0.95" />
        </linearGradient>
        <linearGradient id={id('archMoonD')} x1="15%" y1="5%" x2="85%" y2="95%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
          <stop offset="52%" stopColor="#FFF5D6" stopOpacity="0.98" />
          <stop offset="100%" stopColor="#FFDFA0" stopOpacity="0.94" />
        </linearGradient>
        <radialGradient id={id('archMoonHaloL')} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.7" />
          <stop offset="45%" stopColor={resolvedPink ? '#F472B6' : '#58A2FF'} stopOpacity="0.2" />
          <stop offset="100%" stopColor={resolvedPink ? '#F14379' : '#3484F7'} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id('archMoonHaloD')} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFF8DE" stopOpacity="0.4" />
          <stop offset="45%" stopColor={resolvedPink ? '#FFC2DC' : '#93C5FD'} stopOpacity="0.16" />
          <stop offset="100%" stopColor={resolvedPink ? '#18091E' : '#081635'} stopOpacity="0" />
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
