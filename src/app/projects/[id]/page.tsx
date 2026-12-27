import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { SiGithub } from "react-icons/si";
import Ad, { adColours } from "@/components/ads/Ad";
import HeroDrift from "@/components/ads/HeroDrift";
import NextAd from "@/components/ads/NextAd";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import { campaigns, plateFile } from "@/data/campaigns";
import { projectData } from "@/data/projects";
import "./case.css";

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
  const campaign = campaigns[index];
  const next = (index + 1) % projectData.length;
  return (
    <>
      <Navbar />
      <main id="main-content" className="case" style={adColours(campaign)}>
        <Ad project={project} campaign={campaign} hero>
          <a
            href={project.liveLink}
            target="_blank"
            rel="noopener noreferrer"
            className="ad-button"
          >
            {project.liveLabel}
            <ArrowUpRight size={18} aria-hidden="true" />
          </a>
          {project.githubLink && (
            <a href={project.githubLink} target="_blank" rel="noopener noreferrer">
              <SiGithub size={16} aria-hidden="true" /> Source
            </a>
          )}
          <Link href="/#projects">
            <ArrowLeft size={16} aria-hidden="true" /> All projects
          </Link>
          <HeroDrift />
        </Ad>

        <div className="pitch">
          <dl className="wrap case-facts">
            <div>
              <dt>My role</dt>
              <dd>{project.role}</dd>
            </div>
            <div>
              <dt>Engineering focus</dt>
              <dd>{project.focus}</dd>
            </div>
            <div>
              <dt>Built with</dt>
              <dd>{project.techStack.join(", ")}</dd>
            </div>
          </dl>
          <section className="wrap case-what">
            <h2>What it does</h2>
            {project.features.map((feature) => (
              <div key={feature.title} className="case-feature">
                <h3>{feature.title}</h3>
                <p>{feature.detail}</p>
              </div>
            ))}
          </section>
        </div>

        {project.image && (
          <figure className="case-screen">
            <div
              className="case-set"
              style={{ backgroundImage: `url(${plateFile(campaign)})` }}
            />
            <div className="case-device" data-tall={campaign.key === "stream" || undefined}>
              <Image
                src={project.image}
                alt={project.imageAlt}
                width={campaign.key === "stream" ? 564 : 1265}
                height={campaign.key === "stream" ? 690 : 712}
                sizes="(max-width: 1100px) 90vw, 1000px"
              />
            </div>
            <figcaption>{project.imageSource}</figcaption>
          </figure>
        )}

        <div className="pitch">
          <section className="wrap case-lesson">
            <h2>{project.lessonTitle}</h2>
            <p>{project.lesson}</p>
          </section>
          <div className="wrap case-end">
            <section>
              <h2>The engineering challenge</h2>
              <p>{project.challenges}</p>
            </section>
            <section>
              <h2>What I’d build next</h2>
              <p>{project.futurePlans}</p>
            </section>
          </div>
        </div>
        <NextAd project={projectData[next]} campaign={campaigns[next]} />
      </main>
      <Footer />
    </>
  );
}
