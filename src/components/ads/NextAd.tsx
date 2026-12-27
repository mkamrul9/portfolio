import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { Project } from "@/data/projects";
import { plateFile, type Campaign } from "@/data/campaigns";
import { AdArt, adColours } from "./Ad";

/** The foot of a case study: a slice of the next project's advert. */
export default function NextAd({
  project,
  campaign,
}: {
  project: Project;
  campaign: Campaign;
}) {
  return (
    <Link
      href={`/projects/${project.id}`}
      className="ad ad-hero ad-next"
      data-ad={campaign.key}
      data-on=""
      style={adColours(campaign)}
    >
      <span
        className="ad-plate"
        style={{ backgroundImage: `url(${plateFile(campaign)})` }}
      />
      <AdArt campaign={campaign} />
      <span className="ad-copy">
        <span className="ad-name">Next project</span>
        <strong className="ad-slogan">
          {project.name} <ArrowRight aria-hidden="true" />
        </strong>
      </span>
    </Link>
  );
}
