export type Role = {
  company: string;
  role: string;
  type: string;
  period: string;
  description: string;
  /** Its shirt, in public/clubs. */
  shirt: string;
};

export const experiences: Role[] = [
  {
    company: "Hoplon InfoSec",
    role: "Software Engineer Intern",
    type: "Cybersecurity",
    period: "Dec 2026 — Present",
    description:
      "Joined on 1 December 2026, learning the defensive side of software.",
    shirt: "hoplon",
  },
  {
    company: "Sugarclass",
    role: "Software Engineer Intern",
    type: "Hong Kong · EdTech",
    period: "Aug 2026 — Nov 2026",
    description:
      "Software engineering at a Hong Kong–based education technology company.",
    shirt: "sugar",
  },
];

/** Small, and kept small on the page. */
export const openSource = {
  project: "OWASP BLT",
  href: "https://github.com/OWASP/BLT",
  pulls: ["BLT #6094", "BLT Next #115", "BLT Next #117"],
};
