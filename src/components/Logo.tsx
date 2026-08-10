import type { CSSProperties } from 'react';

type CupProps = { cx: number; top: number; s: number; id: string };

/**
 * One party cup, drawn from the real thing rather than as a plain trapezoid.
 * The details that make it read as a Solo cup: a rolled lip that overhangs the
 * body, the two stacking ridges near the top, a wall that steps inward instead
 * of tapering in one straight line, and a base that flares back out into a foot.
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
    [...profile].reverse().map(([w, y]) => `L ${cx + dir * w} ${y}`).join(' ');

  return (
    <g>
      {/* body: left wall down, round across the foot, right wall back up */}
      <path
        d={`M ${cx - w0} ${top}
            ${down(-1)}
            Q ${cx} ${top + h + 0.85 * s} ${cx + foot} ${yBase}
            ${up(1)}
            L ${cx + w0} ${top}
            Z`}
        fill={`url(#${id}-cup)`}
      />

      {/* the shaded right cheek, and the gloss band down the left */}
      <path
        d={`M ${cx + w0 * 0.45} ${top} L ${cx + w0} ${top} ${down(1)}
            L ${cx + foot * 0.42} ${yBase} Z`}
        fill="#000"
        opacity="0.13"
      />
      <path
        d={`M ${cx - w0 * 0.72} ${top + 0.05 * h}
            L ${cx - w0 * 0.4} ${top + 0.05 * h}
            L ${cx - w3 * 0.36} ${yFoot}
            L ${cx - w3 * 0.66} ${yFoot} Z`}
        fill="#fff"
        opacity="0.16"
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
            d={`M ${cx - (i ? w1 : w0) * 0.95} ${y + 0.8 * s} L ${cx + (i ? w1 : w0) * 0.95} ${y + 0.8 * s}`}
            stroke="#fff"
            strokeOpacity="0.13"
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

      {/* Rolled lip: the underside sits lower than the top face, which is what
          gives the rim its thickness. Then the opening, with the far inner wall
          catching light the way it does when you look slightly down into a cup. */}
      <ellipse cx={cx} cy={top + 0.9 * s} rx={lip} ry={3.5 * s} fill="#8f1119" />
      <ellipse cx={cx} cy={top} rx={lip} ry={3.5 * s} fill="#cf2531" />
      <ellipse cx={cx} cy={top} rx={w0 * 0.9} ry={2.7 * s} fill="#4a0a10" />
      <path
        d={`M ${cx - w0 * 0.9} ${top}
            A ${w0 * 0.9} ${2.7 * s} 0 0 1 ${cx + w0 * 0.9} ${top}`}
        fill="none"
        stroke="#7d1018"
        strokeWidth={0.9 * s}
      />
      {/* specular streak riding along the top face of the lip */}
      <path
        d={`M ${cx - lip * 0.72} ${top + 0.7 * s}
            Q ${cx - lip * 0.3} ${top - 2.5 * s} ${cx + lip * 0.28} ${top - 1.9 * s}`}
        stroke="#fff"
        strokeOpacity="0.5"
        strokeWidth={0.9 * s}
        strokeLinecap="round"
        fill="none"
      />
    </g>
  );
}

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
          <stop offset="0%" stopColor="#b0161f" />
          <stop offset="18%" stopColor="#d93843" />
          <stop offset="52%" stopColor="#c8202e" />
          <stop offset="100%" stopColor="#94101a" />
        </linearGradient>
        <radialGradient id="fg-ball" cx="35%" cy="30%" r="75%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="60%" stopColor="#f4efe1" />
          <stop offset="100%" stopColor="#d9cfb4" />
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
          <ellipse cx={100} cy={42} rx={11.5} ry={11.5} fill="url(#fg-ball)" />
          <ellipse cx={100} cy={42} rx={11.5} ry={11.5} fill="none" stroke="#b7a97f" strokeWidth="0.8" />
          <ellipse cx={96} cy={38} rx={3.4} ry={2.4} fill="#fff" opacity="0.85" />
        </g>
      )}
    </svg>
  );
}

/** The full crest: cup rack inside a brass ring with laurel branches. */
export function Crest({
  className,
  style,
  est = '2014',
}: {
  className?: string;
  style?: CSSProperties;
  est?: string;
}) {
  return (
    <svg viewBox="0 0 240 240" className={className} style={style} role="img" aria-label="LakeRidge Founders Games crest">
      <defs>
        <linearGradient id="fg-brass" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#e5cf8b" />
          <stop offset="45%" stopColor="#c9a227" />
          <stop offset="100%" stopColor="#8f7018" />
        </linearGradient>
        <linearGradient id="fg-crest-cup" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#b0161f" />
          <stop offset="18%" stopColor="#d93843" />
          <stop offset="52%" stopColor="#c8202e" />
          <stop offset="100%" stopColor="#94101a" />
        </linearGradient>
        <radialGradient id="fg-crest-ball" cx="35%" cy="30%" r="75%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="60%" stopColor="#f4efe1" />
          <stop offset="100%" stopColor="#d9cfb4" />
        </radialGradient>
      </defs>

      <circle cx="120" cy="120" r="114" fill="none" stroke="url(#fg-brass)" strokeWidth="2.5" />
      <circle cx="120" cy="120" r="106" fill="none" stroke="url(#fg-brass)" strokeWidth="1" opacity="0.7" />

      {/* Laurel: leaves seated on a stem arc that hugs the inner ring, mirrored
          across the vertical axis. Denser than it needs to be at full size, so
          it still reads as laurel when the crest is 32px wide in the header. */}
      <g opacity="0.95">
        {[0, 1].map((side) => (
          <g key={side} transform={side ? 'translate(240,0) scale(-1,1)' : undefined}>
            <path
              d="M 35.2 74.9 A 96 96 0 0 0 50.9 186.7"
              fill="none"
              stroke="url(#fg-brass)"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            {Array.from({ length: 7 }, (_, i) => {
              const deg = 62 + i * 12;
              const a = (deg * Math.PI) / 180;
              const x = 120 - 96 * Math.sin(a);
              const y = 120 - 96 * Math.cos(a);
              const rot = 90 - deg;
              return (
                <ellipse
                  key={i}
                  cx={x - 5.5 * Math.sin(a)}
                  cy={y - 5.5 * Math.cos(a)}
                  rx="9"
                  ry="3.4"
                  fill="url(#fg-brass)"
                  transform={`rotate(${rot} ${x - 5.5 * Math.sin(a)} ${y - 5.5 * Math.cos(a)})`}
                />
              );
            })}
          </g>
        ))}
      </g>

      {/* ball with its arc */}
      <path
        d="M 62 100 Q 88 46 114 58"
        fill="none"
        stroke="#c9a227"
        strokeWidth="2"
        strokeLinecap="round"
        strokeDasharray="1 7"
        opacity="0.75"
      />
      <circle cx="120" cy="60" r="11.5" fill="url(#fg-crest-ball)" stroke="#b7a97f" strokeWidth="0.8" />
      <ellipse cx="116" cy="56" rx="3.4" ry="2.4" fill="#fff" opacity="0.85" />

      {/* six-cup rack, pointing away from the viewer */}
      <g>
        <Cup cx={120} top={88} s={0.95} id="fg-crest" />
        <Cup cx={101} top={105} s={1.07} id="fg-crest" />
        <Cup cx={139} top={105} s={1.07} id="fg-crest" />
        <Cup cx={81} top={124} s={1.19} id="fg-crest" />
        <Cup cx={120} top={124} s={1.19} id="fg-crest" />
        <Cup cx={159} top={124} s={1.19} id="fg-crest" />
      </g>

      <path d="M 66 186 L 174 186" stroke="url(#fg-brass)" strokeWidth="1.5" />
      <text
        x="120"
        y="203"
        textAnchor="middle"
        fill="#c9a227"
        fontSize="12.5"
        fontWeight="700"
        letterSpacing="3.2"
        fontFamily="var(--font-body)"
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
          LakeRidge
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
