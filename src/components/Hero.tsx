import Image from "next/image";
import { ArrowDownRight, ArrowUpRight, Download } from "lucide-react";
export default function Hero() {
  return (
    <section id="home" className="hero wrap">
      <div className="hero-copy">
        <p className="eyebrow">
          <span className="status-dot" /> SOFTWARE ENGINEER · RUET ECE
        </p>
        <h1>
          Kamrul
          <br />
          <span>
            Islam<span className="name-period">.</span>
          </span>
        </h1>
        <p className="hero-intro">
          Full-stack products, developer tools, and a habit of asking{" "}
          <em>why.</em>
        </p>
        <div className="hero-actions">
          <a className="button button-primary" href="#projects">
            Explore the work <ArrowDownRight size={18} />
          </a>
          <a
            className="button button-quiet"
            href="/Resumemarch.pdf"
            target="_blank"
            rel="noopener noreferrer"
          >
            Résumé <Download size={16} />
          </a>
        </div>
        <a
          className="hero-github"
          href="https://github.com/mkamrul9"
          target="_blank"
          rel="noopener noreferrer"
        >
          Code, in the open <ArrowUpRight size={13} />
        </a>
      </div>
      <div className="hero-portrait">
        <span className="portrait-index">
          01 / THE PERSON BEHIND THE BUILDS
        </span>
        <div className="portrait-frame">
          <Image
            src="/profilepic.jpeg"
            alt="Kamrul Islam"
            fill
            preload
            sizes="(max-width: 700px) 140px, 340px"
            className="portrait-image"
          />
          <span className="portrait-corner" aria-hidden="true">
            ↗
          </span>
        </div>
        <div className="portrait-caption">
          <span>
            Currently at <strong>Sugarclass</strong>
          </span>
          <span>Hong Kong · EdTech</span>
        </div>
      </div>
      <div className="hero-bottom">
        <span>A SMALL COLLECTION OF THINGS THAT WORK.</span>
        <a href="#projects">
          SCROLL TO EXPLORE <ArrowDownRight size={14} />
        </a>
      </div>
    </section>
  );
}
