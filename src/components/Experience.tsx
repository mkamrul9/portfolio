"use client";

import { motion } from "framer-motion";
import { Briefcase, Calendar } from "lucide-react";

type ExperienceItem = {
    role: string;
    company: string;
    duration: string;
    description: string;
    prLinks?: { label: string; href: string }[];
    note?: string;
};

export default function Experience() {
    const experiences: ExperienceItem[] = [
        {
            role: "Software Engineer",
            company: "AlliedOne Limited",
            duration: "July 2026 - Present",
            description:
                "Working part-time as a software engineer contributing to ongoing system architectures and platform optimizations.",
        },
        {
            role: "Open Source Contributor",
            company: "OWASP Foundation",
            duration: "Feb 2026 - Present",
            description:
                "Contributed to the OWASP Bug Logging Tool ecosystem in both BLT core and BLT Next repositories by improving functionality, fixing issues, and collaborating with maintainers.",
            prLinks: [
                {
                    label: "BLT PR #6094",
                    href: "https://github.com/OWASP-BLT/BLT/pull/6094",
                },
                {
                    label: "BLT Next PR #117",
                    href: "https://github.com/OWASP-BLT/BLT-Next/pull/117",
                },
                {
                    label: "BLT Next PR #115",
                    href: "https://github.com/OWASP-BLT/BLT-Next/pull/115",
                },
                {
                    label: "Contribution Proof",
                    href: "https://drive.google.com/file/d/1InI7oETZ2uKq1UiMxZ659lTtgaLharMX/view",
                },
            ],
        },
        {
            role: "Software Engineer (Agile Team Project)",
            company: "Nerdbro / GenZSBD",
            duration: "Jan 2026 - Present",
            description:
                "Collaborated within a 4-engineer agile team to architect and integrate comprehensive leaderboard features across multiple gaming applications on the Nerdbro platform. Optimized competitive tracking systems and enhanced user engagement metrics through efficient database state management.",
            note: "Private repository work.",
        },
    ];

    return (
        <section id="experience" className="relative py-24">
            <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    className="mb-16 text-center"
                >
                    <h2 className="text-3xl font-extrabold text-zinc-100 sm:text-4xl uppercase tracking-widest">
                        <span className="text-[#00FF41]">&gt;</span> Experience
                        <span className="animate-pulse text-[#00FF41]">_</span>
                    </h2>
                </motion.div>

                <div className="relative border-l-2 border-[#00FF41]/30 pl-8 space-y-12">
                    {experiences.map((exp, idx) => (
                        <motion.div
                            key={idx}
                            initial={{ opacity: 0, x: -30 }}
                            whileInView={{ opacity: 1, x: 0 }}
                            viewport={{ once: true }}
                            transition={{ delay: idx * 0.1 }}
                            className="relative"
                        >
                            <div className="absolute -left-[41px] top-1 h-5 w-5 rounded-full border-2 border-[#00FF41] bg-[#050505] shadow-[0_0_10px_rgba(0,255,65,0.5)]"></div>
                            <div className="group rounded-none border border-[#00FF41]/20 bg-[#0a0a0a] p-6 transition-colors hover:border-[#00FF41]/60">
                                <div className="mb-2 flex flex-col md:flex-row md:items-center md:justify-between">
                                    <div className="flex items-center gap-2">
                                        <Briefcase className="text-[#00FF41]" size={20} />
                                        <h3 className="text-xl font-bold text-zinc-100">
                                            {exp.role}
                                        </h3>
                                    </div>
                                    <div className="mt-2 md:mt-0 flex shrink-0 items-center gap-2 text-sm font-medium text-[#00FF41]/80">
                                        <Calendar size={14} />
                                        {exp.duration}
                                    </div>
                                </div>
                                <h4 className="mb-4 text-lg font-medium text-zinc-400">
                                    @ {exp.company}
                                </h4>
                                <p className="leading-relaxed text-zinc-300 text-sm">
                                    {exp.description}
                                </p>
                                {exp.note && (
                                    <p className="mt-3 text-xs font-medium tracking-wide text-zinc-500 uppercase border-l-2 border-zinc-700 pl-2">
                                        {exp.note}
                                    </p>
                                )}
                                {exp.prLinks && (
                                    <div className="mt-4 flex flex-wrap gap-2">
                                        {exp.prLinks.map((pr) => (
                                            <a
                                                key={pr.href}
                                                href={pr.href}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="border border-[#00FF41]/30 bg-[#00FF41]/5 px-3 py-1 text-xs font-medium text-[#00FF41] transition-colors hover:bg-[#00FF41]/20"
                                            >
                                                [{pr.label}]
                                            </a>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </motion.div>
                    ))}
                </div>
            </div>
        </section>
    );
}
