import Image from "next/image";
import {
  ArrowRight,
  AudioLines,
  Mic,
  Library,
  Settings,
  Radio,
  Layers,
  Network,
  GraduationCap,
  Check,
} from "lucide-react";
import type { Project } from "@/data/projects";

function Capture({
  project,
  className = "",
}: {
  project: Project;
  className?: string;
}) {
  return (
    <div className={`art-shot ${className}`}>
      <div className="capture-bar" aria-hidden="true">
        <span>
          <i />
          <i />
          <i />
        </span>
        <small>{project.name}</small>
        <span>↗</span>
      </div>
      <div className="capture-screen">
        <Image
          src={project.image}
          alt={project.imageAlt}
          fill
          sizes="(max-width: 700px) 85vw, 700px"
          className="project-image"
        />
      </div>
    </div>
  );
}
function NativePreview() {
  return (
    <div
      className="native-presentation"
      role="img"
      aria-label="ScoopCast Studio preview based on the original app source"
    >
      <div className="phone-preview" aria-hidden="true">
        <div className="phone-status">
          <span>9:41</span>
          <span>••• ▰</span>
        </div>
        <div className="phone-header">
          <div className="phone-logo">
            <Radio size={13} />
          </div>
          <div>
            <strong>ScoopCast</strong>
            <small>STUDIO</small>
          </div>
          <span className="phone-limit">
            <Layers size={8} /> FREE
          </span>
        </div>
        <div className="phone-stage">
          <span>0:00</span>
          <div className="phone-wave" />
          <small>Tap to record your first scoop</small>
        </div>
        <div className="phone-controls">
          <span>
            <Mic size={22} />
          </span>
        </div>
        <div className="phone-tabs">
          <span>
            <AudioLines size={11} />
            Studio
          </span>
          <span>
            <Library size={11} />
            Library
          </span>
          <span>
            <Settings size={11} />
            Settings
          </span>
        </div>
        <i className="phone-home" />
      </div>
      <div className="native-copy" aria-hidden="true">
        <span className="art-kicker">REACT NATIVE + EXPO</span>
        <strong>
          Every moment.
          <br />
          In context.
        </strong>
        <p>
          Record audio.
          <br />
          Flag key moments.
          <br />
          Keep it on your device.
        </p>
        <span className="native-source">
          Interface preview
          <br />
          from project source
        </span>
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
  const classNames = [
    "art-funding",
    "art-drawing",
    "art-learning",
    "art-board",
    "art-stream",
    "art-native",
  ];
  return (
    <div
      className={`project-visual ${classNames[project.id - 1]} ${large ? "visual-large" : ""}`}
      data-art-theme={project.artTheme}
    >
      {project.id === 1 && (
        <>
          <div className="art-copy" aria-hidden="true">
            <span className="art-kicker">ACADEMIC CROWDFUNDING</span>
            <strong>
              Good ideas.
              <br />
              Real backing.
            </strong>
            <div className="funding-flow">
              <span>Pitch</span>
              <ArrowRight />
              <span>Fund</span>
              <ArrowRight />
              <span>Build</span>
            </div>
          </div>
          <div className="funding-orbit" aria-hidden="true" />
          <Capture project={project} />
          <span className="art-note" aria-hidden="true">
            STUDENT WORKSPACE / PAYMENTS + LIVE UPDATES
          </span>
        </>
      )}
      {project.id === 2 && (
        <>
          <div className="art-copy" aria-hidden="true">
            <span className="art-kicker">AN INFINITE VISUAL WORKSPACE</span>
            <strong>
              Think in
              <br />
              <em>systems.</em>
            </strong>
            <div className="drawing-symbol">
              <span>
                <Network size={24} />
              </span>
              <i />
              <span>API</span>
            </div>
          </div>
          <Capture project={project} />
          <span className="art-note" aria-hidden="true">
            POINTER → SHAPE → PIXEL
          </span>
        </>
      )}
      {project.id === 3 && (
        <>
          <div className="art-copy" aria-hidden="true">
            <span className="art-kicker">LEARNING, CONNECTED</span>
            <strong>
              Your next
              <br />
              “I get it.”
            </strong>
            <div className="learning-symbol">
              <GraduationCap size={23} />
              <span>Student ↔ Tutor</span>
            </div>
          </div>
          <Capture project={project} />
          <div className="learning-path" aria-hidden="true">
            <span>01 Discover</span>
            <ArrowRight />
            <span>02 Book</span>
            <ArrowRight />
            <span>03 Learn</span>
          </div>
        </>
      )}
      {project.id === 4 && (
        <>
          <div className="art-copy" aria-hidden="true">
            <span className="art-kicker">
              <span className="sync-dot" /> REAL-TIME TEAMWORK
            </span>
            <strong>
              Change it here.
              <br />
              See it everywhere.
            </strong>
          </div>
          <div className="sync-label" aria-hidden="true">
            <span>Local action</span>
            <ArrowRight size={12} />
            <span>Server event</span>
            <ArrowRight size={12} />
            <span>
              <Check size={11} /> In sync
            </span>
          </div>
          <Capture project={project} />
        </>
      )}
      {project.id === 5 && (
        <>
          <div className="stream-copy" aria-hidden="true">
            <span className="art-kicker">ZERO DEPENDENCIES</span>
            <strong>
              From terminal.
              <br />
              To any device.
            </strong>
            <code>
              <span>$ </span>npx streamshare-cli start
            </code>
            <p>Files + video over local Wi-Fi.</p>
          </div>
          <Capture project={project} />
        </>
      )}
      {project.id === 6 && <NativePreview />}
    </div>
  );
}
