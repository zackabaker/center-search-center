// The originary scene reduced to a mark: eight figures ringing the amber
// center. Static and unlabeled — the site's glyph, not an illustration.
// Figures take currentColor so the mark sits in any text context.
//
// With `spin`, the ring of figures circulates around the still center — the
// theory as motion: the center holds, the periphery moves. `speed` scales the
// rotation rate (1 = idle ~18s/turn, higher = faster) so search/loading states
// can accelerate it. Reduced-motion is honored globally in globals.css.

const FIGURES: Array<[number, number]> = [
  [50, 12],
  [76.87, 23.13],
  [88, 50],
  [76.87, 76.87],
  [50, 88],
  [23.13, 76.87],
  [12, 50],
  [23.13, 23.13],
];

// The small homepage mark uses the same eight positions as the header.
// The intermediate arrangement follows the hierarchy in the Avalon slides.
const hierarchy = [[50,10],[76,31],[91,61],[73,87],[50,62],[27,87],[9,61],[24,31]];
const branches = [[0,1],[0,7],[7,6],[7,4],[1,4],[1,2],[4,5],[4,3]];

export default function SceneMark({
  size = 16,
  className = '',
  center = 'var(--center, #b86b22)',
  spin = false,
  cycle = false,
  speed = 1,
}: {
  size?: number;
  className?: string;
  center?: string;
  spin?: boolean;
  cycle?: boolean;
  speed?: number;
}) {
  const dur = +(18 / Math.max(speed, 0.1)).toFixed(2);
  return (
    <svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      className={className}
      aria-hidden
      focusable="false"
    >
      {cycle && <>
        <g className="mark-branches" opacity="0" stroke="currentColor" strokeWidth="1.4">
          {branches.map(([a,b]) => <line key={a+'-'+b} x1={hierarchy[a][0]} y1={hierarchy[a][1]} x2={hierarchy[b][0]} y2={hierarchy[b][1]} />)}
        </g>
        <g className="mark-gestures" opacity="0" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
          {FIGURES.map((_, i) => <line key={i} x1="50" x2="50" y1="17" y2="38" transform={'rotate('+i*45+' 50 50)'} />)}
        </g>
      </>}
      <g
        className="scene-ring"
        style={spin ? { animation: `scene-spin ${dur}s linear infinite` } : undefined}
      >
        {FIGURES.map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={7} fill="currentColor"
            style={cycle ? { '--dx': (hierarchy[i][0]-x)+'px', '--dy': (hierarchy[i][1]-y)+'px' } as React.CSSProperties : undefined} />
        ))}
      </g>
      <circle
        cx={50}
        cy={50}
        r={11}
        className={cycle ? "mark-center" : undefined}
        fill={center}
        style={spin ? { animation: `scene-pulse ${(dur / 2).toFixed(2)}s ease-in-out infinite` } : undefined}
      />
    </svg>
  );
}
