import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { SiGithub } from "react-icons/si";
import { campaigns, plateFile } from "@/data/campaigns";
import { projectData } from "@/data/projects";
import Ad from "./ads/Ad";
import Billboard from "./ads/Billboard";

const tabs = projectData.map((project, i) => ({
  name: project.name,
  light: campaigns[i].light,
  ink: campaigns[i].ink,
  plate: plateFile(campaigns[i]),
}));

export default function Projects() {
  return (
    <section id="projects" className="ads">
      <span className="centre-circle" aria-hidden="true" />
      <div className="wrap ads-head">
        <h2>The commercial break</h2>
        <p className="section-intro">
          Six projects I’ve built. Each one gets its own advert, made from the
          real product.
        </p>
      </div>
      <Billboard tabs={tabs}>
        {projectData.map((project, i) => (
          <Ad key={project.id} project={project} campaign={campaigns[i]}>
            <Link href={`/projects/${project.id}`} className="ad-button">
              Case study<span className="sr-only"> of {project.name}</span>
              <ArrowRight size={18} aria-hidden="true" />
            </Link>
            <a href={project.liveLink} target="_blank" rel="noopener noreferrer">
              {project.liveLabel}
              <ArrowUpRight size={16} aria-hidden="true" />
            </a>
            {project.githubLink && (
              <a
                href={project.githubLink}
                target="_blank"
                rel="noopener noreferrer"
              >
                <SiGithub size={16} aria-hidden="true" /> Source
              </a>
            )}
          </Ad>
        ))}
      </Billboard>
    </section>
  );
}
