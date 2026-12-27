import type { CSSProperties } from "react";
import { ArrowUpRight } from "lucide-react";
import "./tactics/tactics.css";

/** 4-3-3, shooting up the board. x and y are in % of the pitch. */
const eleven = [
  { name: "React", number: 11, x: 20, y: 25 },
  { name: "Next.js", number: 9, x: 50, y: 17 },
  { name: "React Native", number: 7, x: 80, y: 25 },
  { name: "TypeScript", number: 8, x: 26, y: 48 },
  { name: "Node.js", number: 6, x: 50, y: 54 },
  { name: "WebSockets", number: 10, x: 74, y: 48 },
  { name: "PostgreSQL", number: 3, x: 14, y: 72 },
  { name: "Prisma", number: 4, x: 37, y: 78 },
  { name: "APIs", number: 5, x: 63, y: 78 },
  { name: "Authentication", number: 2, x: 86, y: 72 },
  { name: "Testing", number: 1, x: 50, y: 97 },
];
/** The move: from the back line to the screen, and in. */
const move = [
  "Testing",
  "PostgreSQL",
  "Prisma",
  "APIs",
  "Node.js",
  "TypeScript",
  "Next.js",
  "React",
].map((name) => eleven.find((player) => player.name === name)!);
const path =
  `M${move.map(({ x, y }) => `${x * 4} ${y * 5}`).join("L")}` + "Q130 50 193 8";

/**
 * Where a spot on the tipped board lands on the screen, in % of the view's
 * width. The same sum the browser does for the board, done here so the shirts
 * can stand in front of it, upright, with every name in the clear.
 */
function stand(x: number, y: number, tilt: number, width: number, above: number) {
  const [sin, cos] = [Math.sin((tilt * Math.PI) / 180), Math.cos((tilt * Math.PI) / 180)];
  const tall = width * 1.3;
  const down = ((y * 5) / 520 - 0.5) * tall;
  const near = 170 / (170 - down * sin);
  return {
    left: (50 + (x / 100 - 0.5) * width * near).toFixed(2),
    top: (above + tall / 2 + down * cos * near).toFixed(2),
    size: near.toFixed(3),
  };
}
/** These match .tactics-view and .tactics-board, wide and narrow. */
const spot = (x: number, y: number) => {
  const wide = stand(x, y, 40, 86, -13);
  const slim = stand(x, y, 26, 95, -5);
  return {
    "--x-wide": `${wide.left}cqw`,
    "--y-wide": `${wide.top}cqw`,
    "--s-wide": wide.size,
    "--x-slim": `${slim.left}cqw`,
    "--y-slim": `${slim.top}cqw`,
    "--s-slim": slim.size,
  } as CSSProperties;
};

const credentials = [
  {
    name: "Pro5.AI",
    href: "https://drive.google.com/file/d/1lW_RHcVwzW8dZQ7inIth0DfBycyZqHad/view?usp=sharing",
  },
  {
    name: "Programming Hero",
    href: "https://drive.google.com/file/d/1dCMdBTrL6bCpGs8TOziKoMqOw1Avb_gi/view?usp=sharing",
  },
];

export default function Skills() {
  return (
    <div id="skills" className="tactics">
      <div className="tactics-notes">
        <h2>The starting eleven</h2>
        <p>
          The tools I build with, in a 4-3-3. The move starts at the database
          and finishes on the screen. Git and Docker come off the bench in every
          match.
        </p>
        <p>Certificates</p>
        {credentials.map(({ name, href }) => (
          <a
            key={name}
            className="quiet-link"
            href={href}
            target="_blank"
            rel="noopener noreferrer"
          >
            {name} <ArrowUpRight size={15} aria-hidden="true" />
          </a>
        ))}
      </div>
      <div className="tactics-view">
        <div className="tactics-board">
          <svg viewBox="0 0 400 520" aria-hidden="true">
            <g className="tactics-lines">
              <rect x="3" y="3" width="394" height="514" />
              <path d="M3 260h394M110 3v72h180V3M110 517v-72h180v72M155 3v26h90V3M155 517v-26h90v26M165 75a42 42 0 0 0 70 0M165 445a42 42 0 0 1 70 0" />
              <circle cx="200" cy="260" r="48" />
            </g>
            <path className="tactics-move" d={path} pathLength="100" />
            <g className="tactics-ball">
              <circle r="6.5" />
              <animateMotion
                dur="6.5s"
                repeatCount="indefinite"
                path={path}
                calcMode="spline"
                keyTimes="0;0.132;0.224;0.316;0.408;0.5;0.627;0.719;0.834;1"
                keyPoints="0;0.174;0.262;0.357;0.477;0.569;0.735;0.851;1;1"
                keySplines=".3 0 .3 1;.3 0 .3 1;.3 0 .3 1;.3 0 .3 1;.3 0 .3 1;.3 0 .3 1;.3 0 .3 1;.4 0 .8 1;0 0 1 1"
              />
            </g>
          </svg>
        </div>
        <ul>
          {eleven.map(({ name, number, x, y }) => (
            <li
              key={name}
              className={number === 1 ? "is-keeper" : undefined}
              style={spot(x, y)}
            >
              <span
                className="tactics-shirt"
                aria-hidden="true"
                style={{
                  backgroundImage: `url(/clubs/${number === 1 ? "keeper" : "kit"}.webp)`,
                }}
              >
                {number}
              </span>
              <b>{name}</b>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
