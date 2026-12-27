import { ArrowUpRight, Play } from "lucide-react";
import Contact from "@/components/Contact";
import { CODEFORCES, LEETCODE, RESUME } from "@/data/links";
import MatchStage from "./MatchStage";
import { HOLDS, minuteAt } from "./tape";
import "./match.css";

function Chapter({
  id,
  index,
  when,
  length = 1.6,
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
  return (
    <MatchStage>
      <Chapter id="home" index={0}>
        <h1>
          Kamrul
          <br />
          Islam
        </h1>
        <p className="lead">
          Software engineer, number nine. This is how I got here, played as one
          move from kick-off to goal.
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
            href={RESUME}
            target="_blank"
            rel="noopener noreferrer"
          >
            Résumé
          </a>
        </div>
      </Chapter>

      <Chapter id="about" index={1} when="Ishwardi, Pabna">
        <h2>It starts in Ishwardi</h2>
        <p>
          A railway town in Pabna. Nobody starts on the big pitch: you get a
          ball and a few cones, and you keep going round them.
        </p>
      </Chapter>

      <Chapter index={2} when="Off to university">
        <h2>Three passes to Rajshahi</h2>
        <p>
          For higher study I moved to Rajshahi and its University of Engineering
          &amp; Technology, RUET. A big pass, and I had to run to meet it.
        </p>
      </Chapter>

      <Chapter index={3} when="March 2022 to July 2026">
        <h2>Four years at RUET</h2>
        <p>
          A BSc in Electrical &amp; Computer Engineering: algorithms, operating
          systems, networks, and a lot of problems on the side.
        </p>
        <p className="chapter-links">
          <Out href={LEETCODE}>100+ on LeetCode</Out>
          <Out href={CODEFORCES}>Codeforces</Out>
        </p>
      </Chapter>

      <Chapter index={4} when="My thesis">
        <h2>Teaching a camera to spot fire</h2>
        <p>
          A detector built in PyTorch, light enough to run on the edge, that
          tells real fire from smoke, sparks and reflections.
        </p>
      </Chapter>

      <Chapter index={5} when="Right now">
        <h2>An MSc, on Saturdays</h2>
        <p>
          I’m taking a part-time Master’s in Computer Science &amp;
          Engineering. Classes are only on Saturdays, so the rest of the week is
          for building.
        </p>
      </Chapter>

      <Chapter index={6} when="One-two with a team-mate">
        <h2>I build it to grow</h2>
        <p>
          Nobody covers the whole pitch alone. Split the work into services, let
          a queue carry the passes, and add players where the game gets heavy.
        </p>
      </Chapter>

      <Chapter index={7} when="Past him, for pace">
        <h2>I make it quick</h2>
        <p>
          Measure first. Then cut whatever people are waiting for: the extra
          query, the heavy payload, the work nobody asked for.
        </p>
      </Chapter>

      <Chapter index={8} when="Over the top of him">
        <h2>I make it hard to break</h2>
        <p>
          Someone will always go for the legs. So check every input, hand out
          only the access that’s needed, and plan for the part that fails.
        </p>
      </Chapter>

      <Chapter index={9} when="August to November 2026">
        <h2>The long ball to Hong Kong</h2>
        <p>
          My first club was Sugarclass, an education technology company on the
          far side of the pitch. I played as a Software Engineer Intern.
        </p>
      </Chapter>

      <Chapter index={10} when="Since 1 December 2026">
        <h2>Now I’m learning to defend</h2>
        <p>
          I joined Hoplon InfoSec, a cybersecurity company, as a Software
          Engineer Intern. You can attack all you like. Someone still has to win
          the ball back.
        </p>
      </Chapter>

      <Chapter id="contact" index={11} when="Penalty" length={1.4}>
        <h2>You take this one</h2>
        <p>
          Aim at the goal, hold to load the shot, let go to strike. Then write
          to me about a good problem.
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
