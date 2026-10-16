import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { projectData } from "@/data/projects";
export default function LessonsLearned() {
  return (
    <section id="learning" className="section wrap learning-section">
      <div className="section-heading">
        <div>
          <p className="eyebrow">02 / NOTES FROM THE BUILD</p>
          <h2>
            Things the code
            <br />
            <span>taught me.</span>
          </h2>
        </div>
        <p className="section-intro">Six projects. Six lessons that stuck.</p>
      </div>
      <div className="learning-ledger">
        {projectData.map((project, index) => (
          <Link
            href={`/projects/${project.id}`}
            key={project.id}
            className="lesson-row"
          >
            <span className="lesson-number">0{index + 1}</span>
            <div>
              <h3>{project.lessonTitle}</h3>
              <p>{project.lesson}</p>
            </div>
            <span className="lesson-project">
              {project.name}
              <ArrowUpRight size={14} />
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
