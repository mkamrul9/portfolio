"use client";

import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { BookOpen, Code, Terminal, Award } from "lucide-react";

export default function About() {
    return (
        <section id="about" className="relative overflow-hidden py-24">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    className="mb-10 text-center md:text-left"
                >
                    <h2 className="text-2xl font-extrabold text-zinc-100 sm:text-3xl uppercase tracking-widest">
                        <span className="text-[#00FF41]">&gt;</span> ./about_me
                        <span className="animate-pulse text-[#00FF41]">_</span>
                    </h2>
                </motion.div>

                <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-2">
                    <motion.div
                        initial={{ opacity: 0, x: -30 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        viewport={{ once: true }}
                        className="space-y-4 text-sm leading-relaxed text-zinc-300 font-mono"
                    >
                        <p>
                            <span className="text-[#00FF41]">$</span> I am a Software Engineer and ECE graduate from <strong>RUET</strong> (BSc in Electrical &amp; Computer Engineering), focused on full-stack engineering, system design, and building practical products with clean architecture.
                        </p>
                        <p>
                            <span className="text-[#00FF41]">$</span> I enjoy building scalable backends and polished frontend experiences, while keeping performance, clarity, and maintainability in mind.
                        </p>
                        <p>
                            <span className="text-[#00FF41]">$</span> Strong problem-solving mindset with <strong>100+ solved LeetCode problems</strong> and consistent algorithmic practice.
                        </p>
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0, x: 30 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        viewport={{ once: true }}
                        className="grid grid-cols-1 gap-4 sm:grid-cols-2"
                    >
                        <InfoCard
                            icon={<BookOpen className="text-[#00FF41]" size={24} />}
                            title="Education"
                            desc="BSc ECE, RUET (Completed)"
                        />
                        <InfoCard
                            icon={<Award className="text-[#00FF41]" size={24} />}
                            title="Certifications"
                            desc={
                                <>
                                    <a href="https://drive.google.com/file/d/1lW_RHcVwzW8dZQ7inIth0DfBycyZqHad/view?usp=sharing" target="_blank" rel="noopener noreferrer" className="hover:text-[#00FF41] hover:underline block mb-1">
                                        [Pro5.AI]
                                    </a>
                                    <a href="https://drive.google.com/file/d/1dCMdBTrL6bCpGs8TOziKoMqOw1Avb_gi/view?usp=sharing" target="_blank" rel="noopener noreferrer" className="hover:text-[#00FF41] hover:underline block">
                                        [Programming Hero]
                                    </a>
                                </>
                            }
                        />
                        <InfoCard
                            icon={<Terminal className="text-[#00FF41]" size={24} />}
                            title="Interests"
                            desc={<>System Design<br />Open Source</>}
                        />
                        <InfoCard
                            icon={<Code className="text-[#00FF41]" size={24} />}
                            title="Problem Solving"
                            desc="100+ LeetCode Problems"
                        />
                    </motion.div>
                </div>
            </div>
        </section>
    );
}

function InfoCard({
    icon,
    title,
    desc,
}: {
    icon: ReactNode;
    title: string;
    desc: ReactNode;
}) {
    return (
        <motion.div
            whileHover={{ y: -4, scale: 1.02 }}
            className="group border border-[#00FF41]/20 bg-[#0a0a0a] p-4 transition-all hover:border-[#00FF41] hover:shadow-[0_0_15px_rgba(0,255,65,0.15)]"
        >
            <div className="mb-4 transition-transform duration-300 group-hover:scale-110">
                {icon}
            </div>
            <h3 className="mb-1 text-base font-bold text-zinc-100">{title}</h3>
            <p className="text-xs text-zinc-400 font-mono">{desc}</p>
        </motion.div>
    );
}
