"use client";

import { motion } from "framer-motion";
import {
    SiAxios,
    SiBetterauth,
    SiCloudinary,
    SiDocker,
    SiExpress,
    SiFastapi,
    SiFramer,
    SiGit,
    SiGithub,
    SiJsonwebtokens,
    SiMongodb,
    SiNextdotjs,
    SiNodedotjs,
    SiPostgresql,
    SiPrisma,
    SiPython,
    SiReact,
    SiShadcnui,
    SiSocketdotio,
    SiStripe,
    SiTailwindcss,
    SiTypescript,
    SiZod,
    SiNginx,
    SiNestjs,
    SiAngular,
    SiDjango,
    SiMysql,
    SiHtml5,
    SiCss,
    SiGnubash,
    SiOpencv
} from "react-icons/si";
import { FaLayerGroup } from "react-icons/fa6";
import { Terminal, BrainCircuit, ScanSearch } from "lucide-react";

export default function Skills() {
    const skillCategories = [
        {
            title: "Languages",
            skills: [
                { name: "TypeScript", icon: SiTypescript },
                { name: "JavaScript", icon: SiTypescript },
                { name: "Python", icon: SiPython },
                { name: "HTML5", icon: SiHtml5 },
                { name: "CSS3", icon: SiCss },
                { name: "Bash", icon: SiGnubash },
            ],
        },
        {
            title: "Frameworks & Libraries",
            skills: [
                { name: "React.js", icon: SiReact },
                { name: "Next.js", icon: SiNextdotjs },
                { name: "AngularJS", icon: SiAngular },
                { name: "Node.js", icon: SiNodedotjs },
                { name: "Express.js", icon: SiExpress },
                { name: "NestJS", icon: SiNestjs },
                { name: "FastAPI", icon: SiFastapi },
                { name: "Django", icon: SiDjango },
                { name: "React Native", icon: SiReact },
                { name: "Tailwind CSS", icon: SiTailwindcss },
                { name: "Shadcn UI", icon: SiShadcnui },
            ],
        },
        {
            title: "Tools, DB & Architecture",
            skills: [
                { name: "PostgreSQL", icon: SiPostgresql },
                { name: "MySQL", icon: SiMysql },
                { name: "MongoDB", icon: SiMongodb },
                { name: "Microservices", icon: FaLayerGroup },
                { name: "Kafka", icon: FaLayerGroup },
                { name: "RabbitMQ", icon: FaLayerGroup },
                { name: "Nginx", icon: SiNginx },
                { name: "Docker", icon: SiDocker },
                { name: "Git", icon: SiGit },
            ],
        },
        {
            title: "Machine Learning",
            skills: [
                { name: "Computer Vision", icon: ScanSearch },
                { name: "OpenCV", icon: SiOpencv },
                { name: "YOLO", icon: BrainCircuit },
                { name: "Object Detection", icon: ScanSearch },
                { name: "CNN", icon: BrainCircuit },
            ],
        },
    ];

    return (
        <section
            id="skills"
            className="relative overflow-hidden border-t border-[#00FF41]/20 bg-[#050505] py-24"
        >
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: "-100px" }}
                    transition={{ duration: 0.6 }}
                    className="mb-20 text-center"
                >
                    <h2 className="text-4xl font-extrabold tracking-tight text-zinc-100 sm:text-5xl uppercase font-mono">
                        <span className="text-[#00FF41]">$</span> ./skills<span className="animate-pulse text-[#00FF41]">_</span>
                    </h2>
                </motion.div>

                <div className="grid grid-cols-1 gap-10 md:grid-cols-2">
                    {skillCategories.map((category, index) => (
                        <motion.div
                            key={category.title}
                            initial={{ opacity: 0, y: 30 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true, margin: "-50px" }}
                            transition={{ duration: 0.4, delay: index * 0.1 }}
                            className="group relative rounded-none border border-[#00FF41]/20 bg-[#0a0a0a] p-8 transition-colors hover:border-[#00FF41]/80 hover:shadow-[0_0_20px_rgba(0,255,65,0.15)]"
                        >
                            <div className="absolute top-0 left-0 w-2 h-2 border-t border-l border-[#00FF41]"></div>
                            <div className="absolute top-0 right-0 w-2 h-2 border-t border-r border-[#00FF41]"></div>
                            <div className="absolute bottom-0 left-0 w-2 h-2 border-b border-l border-[#00FF41]"></div>
                            <div className="absolute bottom-0 right-0 w-2 h-2 border-b border-r border-[#00FF41]"></div>
                            
                            <h3 className="mb-8 border-b border-[#00FF41]/30 pb-4 flex items-center justify-center gap-3 text-xl font-bold text-zinc-100 font-mono">
                                <Terminal size={18} className="text-[#00FF41]" />
                                {category.title}
                            </h3>
                            <div className="flex flex-wrap justify-center gap-3">
                                {category.skills.map((skill) => (
                                    <motion.span
                                        key={skill.name}
                                        whileHover={{
                                            scale: 1.05,
                                            backgroundColor: "#00FF41",
                                            color: "#050505",
                                            borderColor: "#00FF41"
                                        }}
                                        transition={{ type: "tween", duration: 0.1 }}
                                        data-interactive="true"
                                        className="flex cursor-none items-center gap-2 border border-[#00FF41]/30 bg-[#050505] px-3 py-2 text-sm font-mono font-bold text-[#00FF41] transition-colors"
                                    >
                                        <skill.icon size={14} />
                                        {skill.name}
                                    </motion.span>
                                ))}
                            </div>
                        </motion.div>
                    ))}
                </div>
            </div>
        </section>
    );
}
