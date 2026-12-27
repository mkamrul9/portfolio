export type Role = {
  company: string;
  role: string;
  type: string;
  period: string;
  description: string;
  /** Its shirt, in public/clubs. */
  shirt: string;
  links?: { label: string; href: string }[];
};

export const experiences: Role[] = [
  {
    company: "Hoplon InfoSec",
    role: "Intern",
    type: "Cybersecurity",
    period: "Dec 2026 — Present",
    description:
      "Joined on 1 December 2026, learning the defensive side of software.",
    shirt: "hoplon",
  },
  {
    company: "Sugarclass",
    role: "Junior Software Engineer",
    type: "Hong Kong · EdTech",
    period: "Aug 2026 — Nov 2026",
    description:
      "Software engineering at a Hong Kong–based education technology company.",
    shirt: "sugar",
  },
  {
    company: "OWASP Foundation",
    role: "Open Source Contributor",
    type: "BLT / BLT Next",
    period: "Feb 2026 — Present",
    description:
      "Public contributions to the Bug Logging Tool ecosystem, working with maintainers on fixes and functionality.",
    shirt: "owasp",
    links: [
      { label: "BLT #6094", href: "https://github.com/OWASP-BLT/BLT/pull/6094" },
      {
        label: "BLT Next #117",
        href: "https://github.com/OWASP-BLT/BLT-Next/pull/117",
      },
      {
        label: "BLT Next #115",
        href: "https://github.com/OWASP-BLT/BLT-Next/pull/115",
      },
    ],
  },
];
