import { ArrowUpRight } from "lucide-react";
const experiences = [
  {
    company: "Sugarclass",
    role: "Junior Software Engineer",
    type: "Hong Kong · EdTech",
    period: "Aug 2026 — Present",
    description:
      "Software engineering at a Hong Kong–based education technology company.",
  },
  {
    company: "OWASP Foundation",
    role: "Open Source Contributor",
    type: "BLT / BLT Next",
    period: "Feb 2026 — Present",
    description:
      "Public contributions to the Bug Logging Tool ecosystem, working with maintainers on fixes and functionality.",
    links: [
      {
        label: "BLT #6094",
        href: "https://github.com/OWASP-BLT/BLT/pull/6094",
      },
      {
        label: "BLT Next #117",
        href: "https://github.com/OWASP-BLT/BLT-Next/pull/117",
      },
      {
        label: "BLT Next #115",
        href: "https://github.com/OWASP-BLT/BLT-Next/pull/115",
      },
    ],
  },
];
export default function Experience() {
  return (
    <section id="experience" className="section wrap experience-section">
      <div className="section-heading">
        <div>
          <p className="eyebrow">04 / EXPERIENCE</p>
          <h2>
            Where I contribute<span className="accent-period">.</span>
          </h2>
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
    </section>
  );
}
