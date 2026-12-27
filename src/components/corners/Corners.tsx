import type { ReactNode } from "react";
import Image from "next/image";
import { ArrowDown } from "lucide-react";
import { RESUME } from "@/data/links";
import { projectData } from "@/data/projects";
import NoteCover from "../notes/NoteCover";
import Pitch from "./Pitch";
import "./corners.css";

const shirt = (number: number, kit = "kit") => (
  <span
    className="corner-shirt"
    style={{ backgroundImage: `url(/clubs/${kit}.webp)` }}
  >
    {number}
  </span>
);

/** In the order they come down the page; the Guide's little pitch is the same. */
const corners: { href: string; name: string; line: string; art: ReactNode }[] = [
  {
    href: "#projects",
    name: "Projects",
    line: `${projectData.length} things I’ve built`,
    art: (
      <>
        <Image src="/campaigns/kidraw-0.webp" alt="" width={1157} height={955} sizes="190px" />
        <Image src="/campaigns/scoop-0.webp" alt="" width={803} height={1519} sizes="110px" />
        <Image src="/campaigns/panda-0.webp" alt="" width={1380} height={1440} sizes="190px" />
      </>
    ),
  },
  {
    href: "#experience",
    name: "Experience",
    line: "Hoplon InfoSec now, Sugarclass before",
    art: (
      <>
        <Image src="/clubs/sugar.webp" alt="" width={912} height={1080} sizes="180px" />
        <Image src="/clubs/hoplon.webp" alt="" width={912} height={1080} sizes="200px" />
      </>
    ),
  },
  {
    href: "#skills",
    name: "Skills",
    line: "The starting eleven and the bench",
    art: (
      <>
        {shirt(8)}
        {shirt(1, "keeper")}
        {shirt(10)}
      </>
    ),
  },
  {
    href: "#blog",
    name: "Blog",
    line: "What I learned from building these",
    art: (
      <>
        <span data-tone="blue">
          <NoteCover issue={1} id="corner-1" />
        </span>
        <span data-tone="red">
          <NoteCover issue={2} id="corner-2" />
        </span>
      </>
    ),
  },
];

/** The match is over and the ball is on the centre spot: where to next? */
export default function Corners() {
  return (
    <section id="corners" className="section corners">
      <div className="wrap">
        <div className="section-heading">
          <h2>Pick a corner</h2>
          <p className="section-intro">
            That was the short version. There’s a lot more on this page: choose
            a corner, or just keep scrolling.
          </p>
        </div>
        <Pitch>
          {corners.map(({ href, name, line, art }) => (
            <a key={href} href={href} className="corner">
              <span className="corner-words">
                <strong>
                  {name} <ArrowDown aria-hidden="true" />
                </strong>
                <span>{line}</span>
              </span>
              <span
                className={`corner-art is-${href.slice(1)}`}
                aria-hidden="true"
              >
                {art}
              </span>
            </a>
          ))}
        </Pitch>
        <p className="corners-more">
          In a hurry?{" "}
          <a
            className="quiet-link"
            href={RESUME}
            target="_blank"
            rel="noopener noreferrer"
          >
            Take my résumé with you
          </a>
        </p>
      </div>
    </section>
  );
}
