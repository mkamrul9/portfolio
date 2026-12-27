import Image from "next/image";
import type { CSSProperties, ReactNode } from "react";
import type { Project } from "@/data/projects";
import {
  FLAGGED,
  WAVE,
  pieceFile,
  plateFile,
  type Campaign,
} from "@/data/campaigns";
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

/** Someone's always kicking a ball across it. */
function BridgeBall() {
  return (
    <svg className="bridge-ball" viewBox="0 0 960 1000">
      <g>
        <animateMotion
          dur="11s"
          repeatCount="indefinite"
          path="M-1240 893L-640 830C-200 784 120 726 482 726s690 58 1100 120"
        />
        <g>
          <animateTransform
            attributeName="transform"
            type="rotate"
            from="0"
            to="360"
            dur="0.9s"
            repeatCount="indefinite"
          />
          <circle r={16} fill="#fff" />
          <path
            fill="#17200f"
            d="m0-7 6.700 4.900-2.600 7.800h-8.200l-2.600-7.800ZM-4-15.500h8l-4 3.500ZM14.600-6.500l1.200 7-3.800-3.300ZM10.500 12l-6.500 3.600 1.500-4.800ZM-10.500 12l5-1.200 1.500 4.800ZM-14.600-6.500l2.600 3.700-3.800 3.300Z"
          />
        </g>
      </g>
    </svg>
  );
}

function SoundWave() {
  return (
    <div className="sound">
      {WAVE.map((height, i) => (
        <i
          key={i}
          style={css({
            left: `${(-60 + i * 40) / 9.6}%`,
            height: `${height / 10}%`,
            "--i": i,
          })}
        >
          <b
            style={
              FLAGGED.includes(i)
                ? { animation: "none" }
                : {
                    animationDuration: `${0.7 + ((i * 7) % 5) * 0.13}s`,
                    animationDelay: `${-((i * 13) % 9) * 0.17}s`,
                  }
            }
          />
        </i>
      ))}
    </div>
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
      {campaign.key === "skill" && <BridgeBall />}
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
  /** The opening of a case study, rather than one ad among six. */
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
        <div className="ad-links">{children}</div>
      </div>
    </article>
  );
}
