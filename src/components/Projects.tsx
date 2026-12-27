import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { campaigns, plateFile } from "@/data/campaigns";
import { projectData } from "@/data/projects";
import Ad from "./ads/Ad";
import Billboard from "./ads/Billboard";
import ProjectLinks from "./ads/ProjectLinks";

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
          Five apps and two command-line tools. Each gets its own advert, made
          from the real product, with the things only that one can do.
        </p>
      </div>
      <Billboard tabs={tabs}>
        {projectData.map((project, i) => (
          <Ad key={project.id} project={project} campaign={campaigns[i]}>
            <ProjectLinks project={project} />
            <Link href={`/projects/${project.id}`}>
              Case study<span className="sr-only"> of {project.name}</span>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </Ad>
        ))}
      </Billboard>
    </section>
  );
}
