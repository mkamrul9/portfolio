import { ArrowUpRight } from "lucide-react";
import Skills from "./Skills";
export default function About() {
  return (
    <section id="about" className="section about-section">
      <div className="wrap about-grid">
        <div>
          <p className="eyebrow">03 / A LITTLE CONTEXT</p>
          <h2>
            Electrical roots.
            <br />
            <span>Software instincts.</span>
          </h2>
        </div>
        <div className="about-copy">
          <p>
            RUET ECE graduate building across the stack. I’m drawn to real-time
            systems, useful developer tools, and understanding what happens
            underneath.
          </p>
          <div className="about-links">
            <a
              href="https://leetcode.com/u/Kamrul19/"
              target="_blank"
              rel="noopener noreferrer"
            >
              100+ problems solved <ArrowUpRight size={13} />
            </a>
            <a
              href="https://codeforces.com/profile/blue9"
              target="_blank"
              rel="noopener noreferrer"
            >
              Codeforces <ArrowUpRight size={13} />
            </a>
          </div>
          <div className="certification-links">
            <span>CREDENTIALS</span>
            <a
              href="https://drive.google.com/file/d/1lW_RHcVwzW8dZQ7inIth0DfBycyZqHad/view?usp=sharing"
              target="_blank"
              rel="noopener noreferrer"
            >
              Pro5.AI <ArrowUpRight size={12} />
            </a>
            <a
              href="https://drive.google.com/file/d/1dCMdBTrL6bCpGs8TOziKoMqOw1Avb_gi/view?usp=sharing"
              target="_blank"
              rel="noopener noreferrer"
            >
              Programming Hero <ArrowUpRight size={12} />
            </a>
          </div>
        </div>
        <Skills />
      </div>
    </section>
  );
}
