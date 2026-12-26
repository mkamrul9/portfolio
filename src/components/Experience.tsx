import { ArrowUpRight } from "lucide-react";
import { experiences } from "@/data/experience";
import Skills from "./Skills";
export default function Experience() {
  return (
    <section id="experience" className="section wrap experience-section">
      <div className="section-heading">
        <div>
          <h2>Clubs so far</h2>
        </div>
      </div>
      <div className="experience-list">
        {experiences.map((exp) => (
          <article key={exp.company} className="experience-row">
            <div className="experience-meta">
              <span>{exp.period}</span>
              <span>{exp.type}</span>
            </div>
            <div className="experience-content">
              <h3>{exp.company}</h3>
              <p className="experience-company">{exp.role}</p>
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
                      <ArrowUpRight size={13} />
                    </a>
                  ))}
                </div>
              )}
            </div>
          </article>
        ))}
      </div>
      <Skills />
      <div className="certification-links">
        <span>Credentials</span>
        <a
          href="https://drive.google.com/file/d/1lW_RHcVwzW8dZQ7inIth0DfBycyZqHad/view?usp=sharing"
          target="_blank"
          rel="noopener noreferrer"
        >
          Pro5.AI <ArrowUpRight size={14} />
        </a>
        <a
          href="https://drive.google.com/file/d/1dCMdBTrL6bCpGs8TOziKoMqOw1Avb_gi/view?usp=sharing"
          target="_blank"
          rel="noopener noreferrer"
        >
          Programming Hero <ArrowUpRight size={14} />
        </a>
      </div>
    </section>
  );
}
