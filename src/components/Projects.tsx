import Link from "next/link";
import { ArrowUpRight, ArrowRight } from "lucide-react";
import { SiGithub } from "react-icons/si";
import { projectData } from "@/data/projects";
import ProjectVisual from "./ProjectVisual";
export default function Projects() {
  return (
    <section id="projects" className="section wrap">
      <div className="section-heading">
        <div>
          <p className="eyebrow">01 / THE WORK</p>
          <h2>
            Selected builds<span className="accent-period">.</span>
          </h2>
        </div>
        <span className="section-aside">WEB / TOOLS / MOBILE — 2026</span>
      </div>
      <div className="project-grid">
        {projectData.map((project, index) => (
          <article key={project.id} className="project-card">
            <Link
              href={`/projects/${project.id}`}
              className="project-visual-link"
              aria-label={`Explore ${project.name}`}
            >
              <ProjectVisual project={project} />
              <span className="visual-open" aria-hidden="true">
                <ArrowUpRight size={21} />
              </span>
            </Link>
            <div className="project-info">
              <div className="project-kicker">
                <span>{project.category}</span>
                <span>0{index + 1}</span>
              </div>
              <h3>
                <Link href={`/projects/${project.id}`}>
                  {project.name}
                  <ArrowUpRight size={21} />
                </Link>
              </h3>
              <p className="project-description">{project.description}</p>
              <div className="project-bottom">
                <div className="tech-tags">
                  {project.techStack.slice(0, 3).map((tech) => (
                    <span key={tech}>{tech}</span>
                  ))}
                </div>
                <div className="project-links">
                  <Link
                    href={`/projects/${project.id}`}
                    aria-label={`${project.name} case study`}
                  >
                    Case study <ArrowRight size={13} />
                  </Link>
                  <a
                    href={project.liveLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${project.liveLabel}: ${project.name}`}
                  >
                    {project.id === 5
                      ? "npm"
                      : project.id === 6
                        ? "Build"
                        : "Live"}
                    <ArrowUpRight size={13} />
                  </a>
                  {project.githubLink && (
                    <a
                      href={project.githubLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${project.name} source on GitHub`}
                    >
                      <SiGithub size={16} />
                    </a>
                  )}
                </div>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
