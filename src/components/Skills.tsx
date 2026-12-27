import { ArrowUpRight } from "lucide-react";
import Shirt from "./Shirt";

/** 4-3-3, attack first: what you see up front, what holds it up at the back. */
const lines = [
  { name: "Attack", players: ["React", "Next.js", "React Native"] },
  { name: "Midfield", players: ["TypeScript", "Node.js", "WebSockets"] },
  { name: "Defence", players: ["PostgreSQL", "Prisma", "APIs", "Authentication"] },
  { name: "Goalkeeper", players: ["Testing"] },
];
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
    <div id="skills" className="lineup">
      <div className="lineup-notes">
        <h3>The starting eleven</h3>
        <p>
          The tools I build with, in a 4-3-3. Git and Docker come off the bench
          in every match.
        </p>
        <p>
          Certificates:
          <br />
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
        </p>
      </div>
      <div className="formation">
        {lines.map((line) => (
          <ul key={line.name} aria-label={line.name}>
            {line.players.map((player) => (
              <li key={player}>
                <Shirt />
                {player}
              </li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  );
}
