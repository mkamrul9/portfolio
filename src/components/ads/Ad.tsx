import Image from "next/image";
import type { CSSProperties, ReactNode } from "react";
import type { Project } from "@/data/projects";
import { pieceFile, plateFile, type Campaign } from "@/data/campaigns";
import SoundWave from "./SoundWave";
import "./ads.css";

const css = (vars: Record<string, string | number>) => vars as CSSProperties;
export const adColours = (campaign: Campaign) =>
  css({
    "--light": campaign.light,
    "--on-light": campaign.ink,
    "--deep": campaign.deep,
  });

/** The panda watches your pointer, and blinks. */
function PandaEyes() {
  return (
    <svg className="panda-eyes" viewBox="0 0 862.5 900">
      <g className="panda-pupils">
        {[317, 537].map((x) => (
          <g key={x}>
            <circle cx={x} cy={270} r={19} fill="#0b100e" />
            <circle cx={x + 7} cy={262} r={7} fill="#fff" />
          </g>
        ))}
      </g>
      {[319, 539].map((x) => (
        <circle key={x} className="panda-lid" cx={x} cy={264} r={32} fill="#161c1a" />
      ))}
    </svg>
  );
}

export function AdArt({
  campaign,
  eager = false,
}: {
  campaign: Campaign;
  eager?: boolean;
}) {
  return (
    <div className="ad-art" aria-hidden="true">
      {campaign.key === "scoop" && <SoundWave />}
      {campaign.pieces.map((piece, i) => {
        const [left, top, width, w, h] = piece.box;
        const [x, y, turn] = piece.from;
        return (
          <div
            key={i}
            className="piece"
            style={css({
              left: `${left}%`,
              top: `${top}%`,
              width: `${width}%`,
              "--d": piece.depth,
              "--x": `${x}cqw`,
              "--y": `${y}cqh`,
              "--turn": `${turn}deg`,
              "--i": i,
            })}
          >
            <div className="piece-in">
              <div className={piece.idle ? `idle-${piece.idle}` : undefined}>
                <Image
                  src={pieceFile(campaign, i)}
                  alt=""
                  width={w}
                  height={h}
                  loading={eager ? "eager" : "lazy"}
                  sizes={`(max-width: 800px) ${Math.round(width * 0.95)}vw, ${Math.round(width * 0.55)}vw`}
                />
                {campaign.key === "panda" && i === 0 && <PandaEyes />}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default function Ad({
  project,
  campaign,
  hero = false,
  children,
}: {
  project: Project;
  campaign: Campaign;
  /** The opening of a case study, rather than one ad among many. */
  hero?: boolean;
  children: ReactNode;
}) {
  const Name = hero ? "h1" : "h3";
  return (
    <article
      className={hero ? "ad ad-hero" : "ad"}
      data-ad={campaign.key}
      data-on={hero ? "" : undefined}
      style={adColours(campaign)}
    >
      <div
        className="ad-plate"
        style={{ backgroundImage: `url(${plateFile(campaign)})` }}
      />
      <AdArt campaign={campaign} eager={hero} />
      <div className="ad-copy">
        <Name className="ad-name">{project.name}</Name>
        <p className="ad-slogan">
          {campaign.slogan.split(" ").map((word, i) => (
            <span key={i} style={css({ "--w": i })}>
              <span>{word}</span>{" "}
            </span>
          ))}
        </p>
        <p className="ad-line">{project.description}</p>
        {!hero && (
          <ul className="ad-only">
            {project.features.map(({ title }) => (
              <li key={title}>{title}</li>
            ))}
          </ul>
        )}
        {!hero && (
          <p className="ad-tech">
            <b>Under the hood:</b>{" "}
            {project.tech.map(({ name }) => name).join(", ")}
          </p>
        )}
        <div className="ad-links">{children}</div>
      </div>
    </article>
  );
}
