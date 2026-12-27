import type { CSSProperties } from "react";
import { ArrowUpRight } from "lucide-react";
import "./tactics/tactics.css";

/** 4-3-3, shooting up the board. x and y are in % of the pitch. */
const eleven = [
  { name: "React", number: 11, x: 20, y: 25 },
  { name: "Next.js", number: 9, x: 50, y: 17 },
  { name: "Agentic AI", number: 7, x: 80, y: 25 },
  { name: "Node.js", number: 8, x: 26, y: 48 },
  { name: "TypeScript", number: 10, x: 50, y: 54 },
  { name: "Python", number: 6, x: 74, y: 48 },
  { name: "NestJS", number: 3, x: 14, y: 72 },
  { name: "RabbitMQ", number: 4, x: 36, y: 78 },
  { name: "LLMs and RAG", number: 5, x: 65, y: 78 },
  { name: "FastAPI", number: 2, x: 86, y: 72 },
  { name: "PostgreSQL", number: 1, x: 50, y: 97 },
];
const CAPTAIN = 10;
/** Good players all of them, one shout away from coming on. */
const dugouts = [
  { title: "Behind the server", names: ["Redis", "Prisma", "Express", "Socket.IO"] },
  { title: "On the screen", names: ["Tailwind CSS", "React Native", "TanStack Query", "Stripe"] },
  { title: "Down in the engine", names: ["Docker", "Linux", "PyTorch", "C++"] },
];
/** The move: from the goalkeeper to the screen, and in. */
const move = [
  "PostgreSQL",
  "RabbitMQ",
  "NestJS",
  "Node.js",
  "TypeScript",
  "Python",
  "Agentic AI",
  "Next.js",
  "React",
].map((name) => eleven.find((player) => player.name === name)!);
const path =
  `M${move.map(({ x, y }) => `${x * 4} ${y * 5}`).join("L")}` + "Q130 50 193 8";

/** The ball stops at every pair of feet, then flies for the last stretch. */
const run = (() => {
  const steps = move
    .slice(1)
    .map((to, i) => Math.hypot((to.x - move[i].x) * 4, (to.y - move[i].y) * 5));
  // The shot curls: a touch longer than the straight line to goal.
  steps.push(Math.hypot(193 - 80, 8 - 125) * 1.03);
  const beats = steps.map((length) => 0.55 + length / 160);
  const share = (list: number[], total: number) =>
    list.reduce<number[]>((so, n) => [...so, so[so.length - 1] + n / total], [0]);
  const sum = (list: number[]) => list.reduce((a, n) => a + n, 0);
  const fixed = (list: number[]) => list.map((n) => +Math.min(1, n).toFixed(3));
  return {
    points: [...fixed(share(steps, sum(steps))).slice(0, -1), 1, 1].join(";"),
    times: [...fixed(share(beats, sum(beats) / 0.86)).slice(0, -1), 0.86, 1].join(";"),
    splines: [...steps.map((_, i) => (i < steps.length - 1 ? ".3 0 .3 1" : ".4 0 .8 1")), "0 0 1 1"].join(";"),
  };
})();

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
    name: "IBM Cloud Computing & AI",
    href: "https://www.credly.com/badges/48939e46-8241-441d-ae48-7785480289a1/public_url",
  },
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
          The tools I reach for first, with TypeScript wearing the armband. They
          play as microservices: NestJS and FastAPI hold the flanks, and
          RabbitMQ carries the passes in between.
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
                dur="7.5s"
                repeatCount="indefinite"
                path={path}
                calcMode="spline"
                keyTimes={run.times}
                keyPoints={run.points}
                keySplines={run.splines}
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
              <b>
                {name}
                {number === CAPTAIN && <i title="Captain">C</i>}
              </b>
            </li>
          ))}
        </ul>
      </div>
      <div className="bench">
        <h3>On the bench</h3>
        <div className="dugouts">
          {dugouts.map(({ title, names }, row) => (
            <section key={title} className="dugout">
              <h4>{title}</h4>
              <ul>
                {names.map((name, i) => (
                  <li key={name}>
                    <span className="seat" aria-hidden="true">
                      <span className="seat-shirt">{row * 4 + i + 12}</span>
                    </span>
                    <b>{name}</b>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
