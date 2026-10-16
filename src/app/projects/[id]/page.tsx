import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { SiGithub } from "react-icons/si";
import { projectData } from "@/data/projects";
import ProjectVisual from "@/components/ProjectVisual";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

type Props = { params: Promise<{ id: string }> };
export const dynamicParams = false;
export function generateStaticParams() {
  return projectData.map((project) => ({ id: String(project.id) }));
}
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const project = projectData.find((item) => String(item.id) === id);
  return project
    ? { title: project.name, description: project.description }
    : { title: "Project not found" };
}
export default async function ProjectDetailsPage({ params }: Props) {
  const { id } = await params;
  const index = projectData.findIndex((item) => String(item.id) === id);
  const project = projectData[index];
  if (!project) notFound();
  const next = projectData[(index + 1) % projectData.length];
  return (
    <>
      <Navbar />
      <main id="main-content" className="wrap detail-page">
        <Link href="/#projects" className="text-link detail-back">
          <ArrowLeft size={15} /> Back to projects
        </Link>
        <header className="detail-header">
          <p className="eyebrow">{project.category.toUpperCase()}</p>
          <h1>{project.name}</h1>
          <p>{project.description}</p>
          <div className="detail-actions">
            <a
              href={project.liveLink}
              target="_blank"
              rel="noopener noreferrer"
              className="button button-primary"
            >
              {project.liveLabel}
              <ArrowUpRight size={16} />
            </a>
            {project.githubLink && (
              <a
                href={project.githubLink}
                target="_blank"
                rel="noopener noreferrer"
                className="button button-quiet"
              >
                <SiGithub size={15} /> View source
              </a>
            )}
          </div>
        </header>
        <figure className="detail-preview">
          <ProjectVisual project={project} large />
          <figcaption>{project.imageSource}</figcaption>
        </figure>
        <div className="detail-overview">
          <section>
            <h2>What it does</h2>
            {project.features.map((feature) => (
              <div key={feature.title} className="feature-item">
                <h3>{feature.title}</h3>
                <p>{feature.detail}</p>
              </div>
            ))}
          </section>
          <aside className="detail-aside">
            <h3>My role</h3>
            <p>{project.role}</p>
            <h3>Engineering focus</h3>
            <p>{project.focus}</p>
            <h3>Built with</h3>
            <div className="tech-tags">
              {project.techStack.map((tech) => (
                <span key={tech}>{tech}</span>
              ))}
            </div>
          </aside>
        </div>
        <div className="detail-lessons">
          <section>
            <h2>The engineering challenge</h2>
            <p>{project.challenges}</p>
          </section>
          <section>
            <h2>What I’d build next</h2>
            <p>{project.futurePlans}</p>
          </section>
        </div>
        <Link href={`/projects/${next.id}`} className="detail-next">
          <div>
            <small>NEXT PROJECT</small>
            <strong>{next.name}</strong>
          </div>
          <ArrowRight size={28} />
        </Link>
      </main>
      <Footer />
    </>
  );
}
