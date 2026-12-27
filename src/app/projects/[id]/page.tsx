import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { SiGithub } from "react-icons/si";
import { projectData } from "@/data/projects";
import ProjectVisual from "@/components/ProjectVisual";
import Navbar from "@/components/Navbar";
import Shirt from "@/components/Shirt";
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
      <main id="main-content" className="pitch">
        <div className="wrap inner-page">
          <Link href="/#projects" className="quiet-link">
            <ArrowLeft size={16} aria-hidden="true" /> All projects
          </Link>
          <header>
            <div className="detail-title">
              <Shirt team="away" number={index + 2} />
              <p>{project.category}</p>
            </div>
            <h1>{project.name}</h1>
            <p className="page-lead">{project.description}</p>
            <div className="detail-actions">
              <a
                href={project.liveLink}
                target="_blank"
                rel="noopener noreferrer"
                className="button"
              >
                {project.liveLabel}
                <ArrowUpRight size={18} aria-hidden="true" />
              </a>
              {project.githubLink && (
                <a
                  href={project.githubLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="quiet-link"
                >
                  <SiGithub size={17} aria-hidden="true" /> View source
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
              <p>{project.techStack.join(", ")}</p>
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
            <Shirt team="away" number={((index + 1) % projectData.length) + 2} />
            <div>
              <span>Next defender</span>
              <strong>{next.name}</strong>
            </div>
            <ArrowRight size={36} aria-hidden="true" />
          </Link>
        </div>
      </main>
      <Footer />
    </>
  );
}
