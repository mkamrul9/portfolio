import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { SiGithub } from "react-icons/si";
import { projectData } from "@/data/projects";
import ProjectVisual from "./ProjectVisual";
import Shirt from "./Shirt";

export default function Projects() {
  return (
    <section id="projects" className="section">
      <span className="centre-circle" aria-hidden="true" />
      <div className="wrap">
        <div className="section-heading">
          <h2>The highlights</h2>
          <p className="section-intro">
            The six defenders again, as what they really are: projects.
          </p>
        </div>
        {projectData.map((project, index) => (
          <article key={project.id} className="project-row">
            <Shirt team="away" number={index + 2} />
            <div className="project-info">
              <p className="project-kicker">{project.category}</p>
              <h3>
                <Link href={`/projects/${project.id}`}>{project.name}</Link>
              </h3>
              <p>{project.description}</p>
              <p className="tech">{project.techStack.slice(0, 4).join(", ")}</p>
              <div className="project-links">
                <Link
                  href={`/projects/${project.id}`}
                  aria-label={`${project.name} case study`}
                >
                  Case study <ArrowRight size={16} aria-hidden="true" />
                </Link>
                <a
                  href={project.liveLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${project.liveLabel}: ${project.name}`}
                >
                  {project.liveLabel}{" "}
                  <ArrowUpRight size={16} aria-hidden="true" />
                </a>
                {project.githubLink && (
                  <a
                    href={project.githubLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${project.name} source on GitHub`}
                  >
                    <SiGithub size={16} aria-hidden="true" /> Source
                  </a>
                )}
              </div>
            </div>
            <Link
              href={`/projects/${project.id}`}
              aria-label={`Explore ${project.name}`}
            >
              <ProjectVisual project={project} />
            </Link>
          </article>
        ))}
      </div>
    </section>
  );
}
