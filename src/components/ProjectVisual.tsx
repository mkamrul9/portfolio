import Image from "next/image";
import { AudioLines, Mic } from "lucide-react";
import type { Project } from "@/data/projects";

/** ScoopCast's recording screen, redrawn from the app's source. */
function RecordingScreen() {
  return (
    <div className="phone" aria-hidden="true">
      <div className="phone-top">
        <strong>ScoopCast</strong>
        <span>9:41</span>
      </div>
      <div className="phone-stage">
        <span>0:00</span>
        <AudioLines />
        <small>Tap to record</small>
      </div>
      <span className="phone-record">
        <Mic />
      </span>
      <div className="phone-tabs">
        <span>Studio</span>
        <span>Library</span>
        <span>Settings</span>
      </div>
    </div>
  );
}

export default function ProjectVisual({
  project,
  large = false,
}: {
  project: Project;
  large?: boolean;
}) {
  if (project.preview === "native-preview")
    return (
      <div className="shot shot-native" role="img" aria-label={project.imageAlt}>
        <RecordingScreen />
      </div>
    );
  return (
    <div className={`shot ${project.id === 5 ? "shot-tall" : ""}`}>
      <Image
        src={project.image}
        alt={project.imageAlt}
        fill
        loading={large ? "eager" : "lazy"}
        sizes={
          large
            ? "(max-width: 1400px) 95vw, 1280px"
            : "(max-width: 1000px) 95vw, 620px"
        }
      />
    </div>
  );
}
