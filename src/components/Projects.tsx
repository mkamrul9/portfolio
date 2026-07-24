"use client";

import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { projectData } from "@/data/projects";
import { ExternalLink } from "lucide-react";
import { SiGithub } from "react-icons/si";

export default function Projects() {
    return (
        <section id="projects" className="relative overflow-hidden bg-[#050505] py-20 border-t border-[#00FF41]/20">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                <div className="mb-16 text-center">
                    <h2 className="text-3xl font-extrabold text-zinc-100 sm:text-4xl font-mono uppercase">
                        <span className="text-[#00FF41]">ls -la</span> ./projects<span className="animate-pulse text-[#00FF41]">_</span>
                    </h2>
                </div>

                <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
                    {projectData.map((project, idx) => (
                        <motion.div
                            key={project.id}
                            initial={{ opacity: 0, y: 24 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{ delay: idx * 0.08 }}
                            className="group flex flex-col overflow-hidden rounded-none border border-[#00FF41]/20 bg-[#0a0a0a] transition-all hover:border-[#00FF41]/60 hover:shadow-[0_0_15px_rgba(0,255,65,0.15)]"
                        >
                            <div className="relative h-48 w-full overflow-hidden bg-[#050505] border-b border-[#00FF41]/20 p-2">
                                <div className="relative h-full w-full grayscale opacity-70 group-hover:grayscale-0 group-hover:opacity-100 transition-all duration-500">
                                    <Image
                                        src={project.image}
                                        alt={`${project.name} preview`}
                                        fill
                                        className="object-cover"
                                        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                                    />
                                </div>
                                {/* Terminal header overlay */}
                                <div className="absolute top-0 left-0 right-0 bg-[#00FF41]/10 px-2 py-1 text-xs text-[#00FF41] font-mono border-b border-[#00FF41]/20 flex justify-between">
                                    <span>{project.name.toLowerCase().replace(/\s+/g, '_')}.exe</span>
                                    <span>[Running]</span>
                                </div>
                            </div>
                            <div className="flex flex-1 flex-col p-6">
                                <h3 className="mb-2 text-xl font-bold text-zinc-100 font-mono">
                                    <span className="text-[#00FF41]">&gt;</span> {project.name}
                                </h3>
                                <p className="mb-6 line-clamp-3 flex-1 text-sm text-zinc-400 font-mono">
                                    {project.description}
                                </p>
                                <div className="mb-6 flex flex-wrap gap-2">
                                    {project.techStack.slice(0, 4).map((tech) => (
                                        <span key={tech} className="text-xs text-[#00FF41]/70 border border-[#00FF41]/20 px-2 py-1 bg-[#050505]">
                                            {tech}
                                        </span>
                                    ))}
                                    {project.techStack.length > 4 && (
                                        <span className="text-xs text-zinc-500 border border-zinc-800 px-2 py-1 bg-[#050505]">
                                            +{project.techStack.length - 4} more
                                        </span>
                                    )}
                                </div>
                                <div className="mt-auto flex items-center justify-between gap-4">
                                    <a
                                        href={project.githubLink}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="flex items-center justify-center rounded-none bg-[#0a0a0a] border border-zinc-700 p-2 text-zinc-400 transition-colors hover:border-[#00FF41] hover:text-[#00FF41]"
                                        title="View Source"
                                    >
                                        <SiGithub size={20} />
                                    </a>
                                    <a
                                        href={project.liveLink}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="flex flex-1 items-center justify-center gap-2 rounded-none bg-[#00FF41]/10 border border-[#00FF41]/40 px-4 py-2 text-sm font-semibold text-[#00FF41] font-mono transition-colors hover:bg-[#00FF41] hover:text-[#050505]"
                                    >
                                        Execute <ExternalLink size={16} />
                                    </a>
                                </div>
                            </div>
                        </motion.div>
                    ))}
                </div>
            </div>
        </section>
    );
}
