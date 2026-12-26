import Link from "next/link";
import { ArrowRight, ArrowUpRight, Play } from "lucide-react";
import { projectData } from "@/data/projects";
import { experiences } from "@/data/experience";
import Contact from "@/components/Contact";
import MatchStage from "./MatchStage";
import { ballAt } from "./choreography";
import "./match.css";

/** How each project's defender gets beaten, in project order. */
const moves = [
  "Beaten with a step-over",
  "Beaten with a roulette",
  "Beaten with a nutmeg",
  "Beaten with a one-two",
  "Beaten for pace",
  "Beaten with a scoop",
];

const passMap = Array.from({ length: 560 }, (_, i) => {
  const [x, , z] = ballAt((i / 559) * 11.05);
  return `${i ? "L" : "M"}${(x + 52.5).toFixed(1)} ${(z + 34).toFixed(1)}`;
}).join("");

function Chapter({
  id,
  length,
  children,
}: {
  id?: string;
  length: number;
  children: React.ReactNode;
}) {
  return (
    <section
      id={id}
      data-chapter
      className="chapter"
      style={{ "--length": length } as React.CSSProperties}
    >
      <div className="chapter-pin">
        <div className="chapter-copy">{children}</div>
      </div>
    </section>
  );
}

function Out({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children} <ArrowUpRight size={15} aria-hidden="true" />
    </a>
  );
}

export default function MatchStory() {
  const owasp = experiences.find((e) => e.company === "OWASP Foundation")!;
  return (
    <MatchStage passMap={passMap}>
      <Chapter id="home" length={1.5}>
        <h1>
          Kamrul
          <br />
          Islam
        </h1>
        <p className="lead">
          Software engineer, number nine. This is my career so far, played as
          one move from kick-off to goal.
        </p>
        <div className="chapter-actions">
          <a className="match-button" href="#about" data-kickoff>
            <Play size={16} fill="currentColor" aria-hidden="true" /> Kick off
          </a>
          <a className="match-link" href="#projects">
            Skip to the projects
          </a>
          <a
            className="match-link"
            href="/Resumemarch.pdf"
            target="_blank"
            rel="noopener noreferrer"
          >
            Résumé
          </a>
        </div>
      </Chapter>

      <Chapter id="about" length={2}>
        <p className="when">March 2022 to July 2026</p>
        <h2>First, the cone drills</h2>
        <p>
          BSc in Electrical &amp; Computer Engineering at RUET. Algorithms,
          operating systems, networks, and a thesis that taught a YOLO model to
          tell fire from smoke, sparks and reflections.
        </p>
        <p className="chapter-links">
          <Out href="https://leetcode.com/u/Kamrul19/">100+ LeetCode problems</Out>
          <Out href="https://codeforces.com/profile/blue9">Codeforces</Out>
        </p>
      </Chapter>

      <Chapter length={2}>
        <p className="when">Since February 2026</p>
        <h2>Open source is a passing game</h2>
        <p>
          Three passes, three pull requests to OWASP’s Bug Logging Tool. You
          play the ball, a maintainer plays it back better.
        </p>
        <p className="chapter-links">
          {owasp.links!.map((link) => (
            <Out key={link.href} href={link.href}>
              {link.label}
            </Out>
          ))}
        </p>
      </Chapter>

      {projectData.map((project, i) => (
        <Chapter key={project.id} length={1.4}>
          <p className="when">
            Defender {i + 1} of {projectData.length}. {moves[i]}
          </p>
          <h2>{project.name}</h2>
          <p>{project.description}</p>
          <p className="lesson">
            <strong>{project.lessonTitle}</strong> {project.lesson}
          </p>
          <p className="chapter-links">
            <Link href={`/projects/${project.id}`}>
              Case study <ArrowRight size={15} aria-hidden="true" />
            </Link>
            <Out href={project.liveLink}>{project.liveLabel}</Out>
          </p>
        </Chapter>
      ))}

      <Chapter length={2.1}>
        <p className="when">Joined August 2026</p>
        <h2>The long ball to Hong Kong</h2>
        <p>
          I was a Junior Software Engineer at Sugarclass, an education technology
          company on the far side of the pitch.
        </p>
      </Chapter>

      <Chapter length={2.3}>
        <p className="when">Since 1 December 2026</p>
        <h2>Now I’m learning to defend</h2>
        <p>
          I joined Hoplon InfoSec, a cybersecurity company, as an intern. You
          can build all the attacking play you like. Someone still has to win
          the ball back.
        </p>
      </Chapter>

      <Chapter id="contact" length={1.7}>
        <h2>You take this one</h2>
        <p>
          Pick a spot in the goal and shoot. When you’re done with the keeper,
          write to me about a good problem.
        </p>
        <div className="chapter-actions">
          <button type="button" className="match-button" data-shoot>
            Shoot
          </button>
        </div>
        <Contact />
      </Chapter>
    </MatchStage>
  );
}
