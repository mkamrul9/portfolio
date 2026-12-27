import Link from "next/link";
import { ArrowRight, ArrowUpRight, Play } from "lucide-react";
import { projectData } from "@/data/projects";
import { experiences } from "@/data/experience";
import Contact from "@/components/Contact";
import MatchStage from "./MatchStage";
import { HOLDS, minuteAt } from "./tape";
import "./match.css";

/** How each project's defender gets beaten, in project order. */
const moves = [
  "with a step-over",
  "with a roulette",
  "through his legs",
  "with a one-two",
  "for pace",
  "over the top of him",
];
/** The chapter where the six defenders start. */
const FIRST_DUEL = 3;

function Chapter({
  id,
  index,
  when,
  length = 1.3,
  children,
}: {
  id?: string;
  index: number;
  when?: React.ReactNode;
  length?: number;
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
        <div className="chapter-copy">
          {when && (
            <p className="when">
              <span aria-hidden="true">{minuteAt(HOLDS[index])}′</span> {when}
            </p>
          )}
          {children}
        </div>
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
  const long = FIRST_DUEL + projectData.length;
  return (
    <MatchStage>
      <Chapter id="home" index={0}>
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
          <a className="button" href="#about" data-kickoff>
            <Play size={16} fill="currentColor" aria-hidden="true" /> Kick off
          </a>
          <a className="quiet-link" href="#projects">
            Skip to the projects
          </a>
          <a
            className="quiet-link"
            href="/Resumemarch.pdf"
            target="_blank"
            rel="noopener noreferrer"
          >
            Résumé
          </a>
        </div>
      </Chapter>

      <Chapter id="about" index={1} when="March 2022 to July 2026">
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

      <Chapter index={2} when="Since February 2026">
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
        <Chapter
          key={project.id}
          index={FIRST_DUEL + i}
          when={`Past their number ${i + 2}, ${moves[i]}`}
        >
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

      <Chapter index={long} when="August to November 2026">
        <h2>The long ball to Hong Kong</h2>
        <p>
          Next came Sugarclass, an education technology company on the far side
          of the pitch, where I was a Junior Software Engineer.
        </p>
      </Chapter>

      <Chapter index={long + 1} when="Since 1 December 2026">
        <h2>Now I’m learning to defend</h2>
        <p>
          I joined Hoplon InfoSec, a cybersecurity company, as an intern. You
          can build all the attacking play you like. Someone still has to win
          the ball back.
        </p>
      </Chapter>

      <Chapter id="contact" index={long + 2} when="Penalty" length={1.2}>
        <h2>You take this one</h2>
        <p>
          Aim at the goal, hold to load the shot, let go to strike. When you’re
          done with the keeper, write to me about a good problem.
        </p>
        <div className="chapter-actions">
          <button type="button" className="button shoot" data-shoot>
            <span>Hold to shoot</span>
          </button>
        </div>
        <Contact />
      </Chapter>
    </MatchStage>
  );
}
