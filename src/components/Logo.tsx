import type { CSSProperties } from 'react';

type CupProps = { cx: number; top: number; s: number; id: string };

/**
 * One party cup. The details that identify a red Solo cup: a white rolled lip
 * that overhangs the wall, the two stacking ridges near the top, a wall that
 * steps inward in stages rather than tapering on one straight line, and a base
 * that flares back out into a foot.
 */
function Cup({ cx, top, s, id }: CupProps) {
  const h = 27.5 * s;
  const lip = 11.8 * s; // the rolled lip overhangs the wall
  const w0 = 11.0 * s; // wall, just under the lip
  const w1 = 10.1 * s; // below the upper stacking ridge
  const w2 = 9.4 * s; // below the lower ridge
  const w3 = 7.7 * s; // narrowest point, just above the foot
  const foot = 8.2 * s; // the base flares back out

  const yR1 = top + 0.2 * h;
  const yR2 = top + 0.38 * h;
  const yFoot = top + 0.93 * h;
  const yBase = top + 0.985 * h;

  /** Wall profile from lip to foot, as [halfWidth, y] pairs. */
  const profile: Array<[number, number]> = [
    [w0, top + 0.04 * h],
    [w1, yR1],
    [w2, yR2],
    [w3, yFoot],
    [foot, yBase],
  ];
  const down = (dir: 1 | -1) => profile.map(([w, y]) => `L ${cx + dir * w} ${y}`).join(' ');
  const up = (dir: 1 | -1) =>
    [...profile]
      .reverse()
      .map(([w, y]) => `L ${cx + dir * w} ${y}`)
      .join(' ');

  return (
    <g>
      {/* body */}
      <path
        d={`M ${cx - w0} ${top}
            ${down(-1)}
            Q ${cx} ${top + h + 0.85 * s} ${cx + foot} ${yBase}
            ${up(1)}
            L ${cx + w0} ${top}
            Z`}
        fill={`url(#${id}-cup)`}
        stroke="#6d0d13"
        strokeWidth={0.5 * s}
        strokeOpacity="0.5"
      />

      {/* shaded right cheek, and the gloss band down the near side */}
      <path
        d={`M ${cx + w0 * 0.45} ${top} L ${cx + w0} ${top} ${down(1)}
            L ${cx + foot * 0.42} ${yBase} Z`}
        fill="#000"
        opacity="0.14"
      />
      <path
        d={`M ${cx - w0 * 0.7} ${top + 0.06 * h}
            L ${cx - w0 * 0.34} ${top + 0.06 * h}
            L ${cx - w3 * 0.3} ${yFoot}
            L ${cx - w3 * 0.66} ${yFoot} Z`}
        fill="#fff"
        opacity="0.2"
      />

      {/* the two stacking ridges — a dark line with a lit edge under it */}
      {[yR1, yR2].map((y, i) => (
        <g key={i}>
          <path
            d={`M ${cx - (i ? w1 : w0) * 0.99} ${y} L ${cx + (i ? w1 : w0) * 0.99} ${y}`}
            stroke="#000"
            strokeOpacity="0.16"
            strokeWidth={0.9 * s}
          />
          <path
            d={`M ${cx - (i ? w1 : w0) * 0.95} ${y + 0.8 * s} L ${cx + (i ? w1 : w0) * 0.95} ${
              y + 0.8 * s
            }`}
            stroke="#fff"
            strokeOpacity="0.14"
            strokeWidth={0.6 * s}
          />
        </g>
      ))}

      {/* foot: a darker band where the base kicks back out */}
      <path
        d={`M ${cx - w3} ${yFoot} L ${cx - foot} ${yBase}
            Q ${cx} ${top + h + 0.85 * s} ${cx + foot} ${yBase}
            L ${cx + w3} ${yFoot} Z`}
        fill="#000"
        opacity="0.1"
      />

      {/* White rolled lip: the underside sits lower than the top face, which is
          what gives the rim its thickness. Then the dark opening inside it. */}
      <ellipse cx={cx} cy={top + 1.1 * s} rx={lip} ry={3.6 * s} fill="#cbbfa8" />
      <ellipse cx={cx} cy={top} rx={lip} ry={3.6 * s} fill="#f7f2e6" />
      <ellipse cx={cx} cy={top + 0.25 * s} rx={w0 * 0.85} ry={2.6 * s} fill="#6b0f16" />
      <ellipse cx={cx} cy={top - 0.1 * s} rx={w0 * 0.85} ry={2.5 * s} fill="#4a0a10" />
      {/* specular streak riding along the top face of the lip */}
      <path
        d={`M ${cx - lip * 0.74} ${top + 0.6 * s}
            Q ${cx - lip * 0.3} ${top - 2.6 * s} ${cx + lip * 0.3} ${top - 2.0 * s}`}
        stroke="#fff"
        strokeOpacity="0.75"
        strokeWidth={0.9 * s}
        strokeLinecap="round"
        fill="none"
      />
    </g>
  );
}

const CUP_STOPS = (
  <>
    <stop offset="0%" stopColor="#8f1219" />
    <stop offset="16%" stopColor="#c62b33" />
    <stop offset="46%" stopColor="#b01f26" />
    <stop offset="100%" stopColor="#7d0f16" />
  </>
);

const BALL_STOPS = (
  <>
    <stop offset="0%" stopColor="#ffffff" />
    <stop offset="58%" stopColor="#f4efe1" />
    <stop offset="100%" stopColor="#cdc2a6" />
  </>
);

/** The bare mark — six cups and a ball — for headers, footers, and small spaces. */
export function CupRack({
  className,
  showBall = true,
  showArc = true,
  /** Without the arc the artwork is much narrower, so crop in to keep the mark from floating. */
  viewBox = showArc ? '0 0 200 156' : '56 28 88 112',
}: {
  className?: string;
  showBall?: boolean;
  showArc?: boolean;
  viewBox?: string;
}) {
  return (
    <svg viewBox={viewBox} className={className} role="img" aria-label="Six cups and a ball">
      <defs>
        <linearGradient id="fg-cup" x1="0" y1="0" x2="1" y2="0">
          {CUP_STOPS}
        </linearGradient>
        <radialGradient id="fg-ball" cx="35%" cy="30%" r="75%">
          {BALL_STOPS}
        </radialGradient>
      </defs>

      {showArc && (
        <path
          d="M 30 92 Q 58 16 96 40"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeDasharray="1 8"
          opacity="0.55"
        />
      )}

      {/* One cup at the back, then two, then three across the front: the rack
          points away from the viewer, which is what makes it read as a triangle. */}
      <Cup cx={100} top={76} s={0.8} id="fg" />
      <Cup cx={87} top={90} s={0.9} id="fg" />
      <Cup cx={113} top={90} s={0.9} id="fg" />
      <Cup cx={74} top={106} s={1} id="fg" />
      <Cup cx={100} top={106} s={1} id="fg" />
      <Cup cx={126} top={106} s={1} id="fg" />

      {showBall && (
        <g>
          <circle cx={100} cy={42} r={11.5} fill="url(#fg-ball)" />
          <circle cx={100} cy={42} r={11.5} fill="none" stroke="#b7a97f" strokeWidth="0.8" />
          <ellipse cx={96} cy={38} rx={3.4} ry={2.4} fill="#fff" opacity="0.85" />
        </g>
      )}
    </svg>
  );
}

/**
 * The club seal: the rack and ball inside a double ring, with the name set
 * around the circumference and a pair of gold saltires separating the two
 * halves of the lettering.
 */
export function Crest({
  className,
  style,
  est = '2014',
  name = 'LAKERIDGE',
  subtitle = 'FOUNDERS GAMES',
}: {
  className?: string;
  style?: CSSProperties;
  est?: string;
  name?: string;
  subtitle?: string;
}) {
  const GREEN = '#12402a';
  const GOLD = '#c2a044';
  const CREAM = '#faf6ec';

  return (
    <svg
      viewBox="0 0 240 240"
      className={className}
      style={style}
      role="img"
      aria-label={`${name} ${subtitle} crest, established ${est}`}
    >
      <defs>
        <linearGradient id="fg-crest-cup" x1="0" y1="0" x2="1" y2="0">
          {CUP_STOPS}
        </linearGradient>
        <radialGradient id="fg-crest-ball" cx="35%" cy="30%" r="75%">
          {BALL_STOPS}
        </radialGradient>
        <radialGradient id="fg-crest-shadow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#12402a" stopOpacity="0.3" />
          <stop offset="100%" stopColor="#12402a" stopOpacity="0" />
        </radialGradient>
        {/* Text baselines. Top runs left-to-right over the crown; the bottom arc
            runs left-to-right underneath so its letters stay upright too. */}
        <path id="fg-arc-top" d="M 33 120 A 87 87 0 0 1 207 120" fill="none" />
        <path id="fg-arc-bottom" d="M 26 120 A 94 94 0 0 0 214 120" fill="none" />
      </defs>

      {/* badge ground and its rings */}
      <circle cx="120" cy="120" r="119" fill={CREAM} />
      <circle cx="120" cy="120" r="114.5" fill="none" stroke={GREEN} strokeWidth="6" />
      <circle cx="120" cy="120" r="107" fill="none" stroke={GOLD} strokeWidth="3" />
      <circle cx="120" cy="120" r="74" fill="none" stroke={GREEN} strokeWidth="1.6" />
      <circle cx="120" cy="120" r="71" fill="none" stroke={GOLD} strokeWidth="0.9" opacity="0.8" />

      {/* the name, set around the rim */}
      <text
        fill={GREEN}
        fontFamily="var(--font-playfair), Georgia, serif"
        fontSize="22"
        fontWeight="700"
        letterSpacing="5"
      >
        <textPath href="#fg-arc-top" startOffset="50%" textAnchor="middle">
          {name}
        </textPath>
      </text>
      <text
        fill={GREEN}
        fontFamily="var(--font-playfair), Georgia, serif"
        fontSize="19"
        fontWeight="700"
        letterSpacing="3.5"
      >
        <textPath href="#fg-arc-bottom" startOffset="50%" textAnchor="middle">
          {subtitle}
        </textPath>
      </text>

      {/* gold saltires closing the gap between the two halves of the lettering */}
      {[-1, 1].map((side) => (
        <g key={side} stroke={GOLD} strokeWidth="2.2" strokeLinecap="round">
          <path d={`M ${120 + side * 100} 111 L ${120 + side * 84} 129`} />
          <path d={`M ${120 + side * 84} 111 L ${120 + side * 100} 129`} />
        </g>
      ))}

      {/* ball, floating above the rack */}
      <circle cx="120" cy="63" r="14" fill="url(#fg-crest-ball)" />
      <circle cx="120" cy="63" r="14" fill="none" stroke="#b0a586" strokeWidth="0.9" />
      <ellipse cx="115" cy="58" rx="4.4" ry="3.1" fill="#fff" opacity="0.9" />

      {/* the rack sits on a soft shadow so it doesn't float on the cream */}
      <ellipse cx="120" cy="158" rx="60" ry="7.5" fill="url(#fg-crest-shadow)" />
      <g>
        <Cup cx={120} top={88} s={0.94} id="fg-crest" />
        <Cup cx={101} top={104} s={1.06} id="fg-crest" />
        <Cup cx={139} top={104} s={1.06} id="fg-crest" />
        <Cup cx={82} top={122} s={1.18} id="fg-crest" />
        <Cup cx={120} top={122} s={1.18} id="fg-crest" />
        <Cup cx={158} top={122} s={1.18} id="fg-crest" />
      </g>

      <text
        x="120"
        y="180"
        textAnchor="middle"
        fill={GREEN}
        fontFamily="var(--font-playfair), Georgia, serif"
        fontSize="13"
        fontWeight="700"
        letterSpacing="3"
      >
        EST. {est}
      </text>
    </svg>
  );
}

/** Compact lockup for headers and nav bars. */
export function Wordmark({ dark = false }: { dark?: boolean }) {
  return (
    <span className="flex items-center gap-3">
      <span className={dark ? 'text-brass-300' : 'text-club-700'}>
        <CupRack className="h-12 w-auto" showArc={false} />
      </span>
      <span className="leading-none">
        <span
          className={`block eyebrow ${dark ? 'text-brass-300' : 'text-brass-600'}`}
          style={{ fontSize: '0.5625rem' }}
        >
          Lakeridge
        </span>
        <span
          className={`block font-display text-[1.35rem] font-bold ${
            dark ? 'text-ivory-100' : 'text-club-900'
          }`}
        >
          Founders Games
        </span>
      </span>
    </span>
  );
}
