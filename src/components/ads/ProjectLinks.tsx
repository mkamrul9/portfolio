import { ArrowUpRight } from "lucide-react";
import { SiGithub } from "react-icons/si";
import type { Project } from "@/data/projects";

/** Try it, then read it. Without anywhere to try it, the code comes first. */
export default function ProjectLinks({ project }: { project: Project }) {
  const { name, liveLink, liveLabel, githubLink } = project;
  return (
    <>
      {liveLink && (
        <a
          href={liveLink}
          target="_blank"
          rel="noopener noreferrer"
          className="ad-button"
        >
          {liveLabel}
          <span className="sr-only">: {name}</span>
          <ArrowUpRight size={18} aria-hidden="true" />
        </a>
      )}
      {githubLink && (
        <a
          href={githubLink}
          target="_blank"
          rel="noopener noreferrer"
          className={liveLink ? undefined : "ad-button"}
        >
          <SiGithub size={16} aria-hidden="true" />
          {liveLink ? "GitHub" : "Get it on GitHub"}
          <span className="sr-only">: {name}</span>
        </a>
      )}
    </>
  );
}
