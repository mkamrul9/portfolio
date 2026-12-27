import { ArrowUpRight } from "lucide-react";
import { experiences } from "@/data/experience";
import Skills from "./Skills";

export default function Experience() {
  return (
    <section id="experience" className="section">
      <div className="wrap">
        <div className="section-heading">
          <h2>Clubs so far</h2>
        </div>
        {experiences.map((exp) => (
          <article
            key={exp.company}
            className={`club ${exp.period.endsWith("Present") ? "is-current" : ""}`}
          >
            <p className="club-years">{exp.period}</p>
            <div>
              <h3>{exp.company}</h3>
              <p className="club-role">{exp.role}</p>
              <p className="club-type">{exp.type}</p>
            </div>
            <div className="club-about">
              <p>{exp.description}</p>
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
        <Skills />
      </div>
    </section>
  );
}
