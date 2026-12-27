import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { experiences } from "@/data/experience";
import Rail from "./clubs/Rail";
import Skills from "./Skills";
import "./clubs/clubs.css";

export default function Experience() {
  return (
    <section id="experience" className="section">
      <div className="wrap">
        <div className="section-heading">
          <h2>Clubs so far</h2>
          <p className="section-intro">Every place I’ve played, newest first.</p>
        </div>
        <Rail>
          {experiences.map((exp, i) => (
            <article
              key={exp.company}
              className={[
                "club",
                i === 0 && "is-first",
                exp.period.endsWith("Present") && "is-current",
              ]
                .filter(Boolean)
                .join(" ")}
            >
              <div className="club-shirt">
                <Image
                  src={`/clubs/${exp.shirt}.webp`}
                  alt=""
                  width={912}
                  height={1080}
                  sizes="(max-width: 760px) 42vw, 400px"
                />
              </div>
              <div className="club-about">
                <p className="club-years">{exp.period}</p>
                <h3>{exp.company}</h3>
                <p className="club-role">{exp.role}</p>
                <p className="club-type">{exp.type}</p>
                <p className="club-text">{exp.description}</p>
                {exp.links && (
                  <div className="contribution-links">
                    {exp.links.map((link) => (
                      <a
                        key={link.href}
                        href={link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {link.label}
                        <ArrowUpRight size={15} aria-hidden="true" />
                      </a>
                    ))}
                  </div>
                )}
              </div>
            </article>
          ))}
        </Rail>
        <Skills />
      </div>
    </section>
  );
}
