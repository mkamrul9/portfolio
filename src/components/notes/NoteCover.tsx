import "./notes.css";

/** Four moves from the coach's chalkboard; each issue takes the next one. */
const plays = [
  {
    // One-two past the marker
    pass: ["M92 330 300 196", "M322 176 330 74"],
    run: ["M96 306C150 210 210 120 318 60"],
    ours: [
      [78, 344],
      [318, 186],
    ],
    theirs: [
      [196, 214],
      [404, 128],
      [420, 250],
    ],
  },
  {
    // The full-back goes round the outside
    pass: ["M150 236 372 268", "M392 252 520 118"],
    run: ["M96 350C250 420 470 372 534 132"],
    ours: [
      [82, 336],
      [132, 232],
      [390, 270],
    ],
    theirs: [
      [250, 200],
      [470, 210],
    ],
  },
  {
    // Through ball between the centre-backs
    pass: ["M120 300 418 116"],
    run: ["M330 330C320 250 380 190 430 126", "M176 120C260 80 330 74 392 88"],
    ours: [
      [102, 312],
      [332, 352],
      [158, 126],
    ],
    theirs: [
      [226, 168],
      [350, 238],
      [470, 260],
    ],
  },
  {
    // In-swinging corner, near-post run
    pass: ["M56 60C190 40 330 60 384 172"],
    run: ["M250 350C300 300 350 250 380 190", "M430 372C450 300 440 240 414 196"],
    ours: [
      [42, 66],
      [240, 366],
      [432, 390],
    ],
    theirs: [
      [330, 208],
      [470, 170],
      [250, 200],
    ],
  },
];

/** `id` keeps its chalk apart when the same play is on the page twice. */
export default function NoteCover({
  issue,
  id = String(issue),
}: {
  issue: number;
  id?: string;
}) {
  const play = plays[(issue - 1) % plays.length];
  return (
    <svg className="note-play" viewBox="0 0 600 430" aria-hidden="true">
      <defs>
        <marker
          id={`tip-${id}`}
          viewBox="0 0 12 12"
          refX="9"
          refY="6"
          markerWidth="5"
          markerHeight="5"
          orient="auto-start-reverse"
        >
          <path d="M2 1l8 5-8 5" fill="none" stroke="context-stroke" strokeWidth="2.4" />
        </marker>
        <filter id={`chalk-${id}`} x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="2" seed={issue} />
          <feDisplacementMap in="SourceGraphic" scale="5" />
        </filter>
      </defs>
      <g filter={`url(#chalk-${id})`}>
        <path className="play-pitch" d="M620 60H470v310h150M620 140h-72v150h72" />
        {play.run.map((d) => (
          <path key={d} className="play-run" d={d} markerEnd={`url(#tip-${id})`} />
        ))}
        {play.pass.map((d) => (
          <path
            key={d}
            className="play-pass"
            d={d}
            pathLength="100"
            markerEnd={`url(#tip-${id})`}
          />
        ))}
        {play.ours.map(([x, y]) => (
          <circle key={`${x}-${y}`} className="play-us" cx={x} cy={y} r="19" />
        ))}
        {play.theirs.map(([x, y]) => (
          <path
            key={`${x}-${y}`}
            className="play-them"
            d={`M${x - 15} ${y - 15}l30 30m0-30l-30 30`}
          />
        ))}
      </g>
    </svg>
  );
}

export const coverTone = (issue: number) =>
  ["blue", "red", "yellow", "night"][(issue - 1) % 4];
