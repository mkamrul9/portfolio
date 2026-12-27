import type { CSSProperties } from "react";
import { ArrowUpRight } from "lucide-react";
import "./tactics/tactics.css";

/** 4-3-3, shooting up the board. x and y are in % of the pitch. */
const eleven = [
  { name: "React", number: 11, x: 20, y: 28 },
  { name: "Next.js", number: 9, x: 50, y: 21 },
  { name: "React Native", number: 7, x: 80, y: 28 },
  { name: "TypeScript", number: 8, x: 27, y: 50 },
  { name: "Node.js", number: 6, x: 50, y: 57 },
  { name: "WebSockets", number: 10, x: 73, y: 50 },
  { name: "PostgreSQL", number: 3, x: 15, y: 73 },
  { name: "Prisma", number: 4, x: 37, y: 80 },
  { name: "APIs", number: 5, x: 63, y: 80 },
  { name: "Authentication", number: 2, x: 85, y: 73 },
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
                keyTimes="0;0.133;0.225;0.317;0.409;0.501;0.621;0.713;0.828;1"
                keyPoints="0;0.174;0.268;0.363;0.478;0.568;0.725;0.84;1;1"
                keySplines=".3 0 .3 1;.3 0 .3 1;.3 0 .3 1;.3 0 .3 1;.3 0 .3 1;.3 0 .3 1;.3 0 .3 1;.4 0 .8 1;0 0 1 1"
              />
            </g>
          </svg>
          <ul>
            {eleven.map(({ name, number, x, y }) => (
              <li
                key={name}
                className={number === 1 ? "is-keeper" : undefined}
                style={
                  {
                    left: `${x}%`,
                    top: `${(y * 5) / 5.2}%`,
                  } as CSSProperties
                }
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
    </div>
  );
}
