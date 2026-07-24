"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { Download, TerminalSquare } from "lucide-react";
import { motion } from "framer-motion";
import { FaFacebookF, FaLinkedinIn } from "react-icons/fa6";
import { SiGithub, SiLeetcode, SiCodeforces } from "react-icons/si";
import { useState, useEffect } from "react";

export default function Hero() {
    const [text, setText] = useState("");
    const fullText = "Kamrul Islam";
    const [cursorVisible, setCursorVisible] = useState(true);

    useEffect(() => {
        let index = 0;
        const timer = setInterval(() => {
            if (index <= fullText.length) {
                setText(fullText.substring(0, index));
                index++;
            } else {
                clearInterval(timer);
            }
        }, 150);
        return () => clearInterval(timer);
    }, []);

    useEffect(() => {
        const cursorTimer = setInterval(() => {
            setCursorVisible((v) => !v);
        }, 500);
        return () => clearInterval(cursorTimer);
    }, []);

    const containerVariants = {
        hidden: { opacity: 0 },
        visible: {
            opacity: 1,
            transition: { staggerChildren: 0.2 },
        },
    } as const;

    const itemVariants = {
        hidden: { opacity: 0, y: 20 },
        visible: {
            opacity: 1,
            y: 0,
            transition: { duration: 0.5, ease: "easeOut" },
        },
    } as const;

    return (
        <section
            id="home"
            className="flex min-h-screen items-center justify-center overflow-hidden pt-20"
        >
            <div className="relative mx-auto flex max-w-7xl flex-col-reverse items-center gap-12 px-4 sm:px-6 lg:flex-row lg:px-8">
                <motion.div
                    className="z-10 flex-1 text-center md:text-left"
                    variants={containerVariants}
                    initial="hidden"
                    animate="visible"
                >
                    <motion.div variants={itemVariants} className="mb-4 inline-flex items-center gap-2 border border-[#00FF41]/30 bg-[#00FF41]/10 px-3 py-1 text-sm font-mono text-[#00FF41]">
                        <TerminalSquare size={16} />
                        <span>System initializing...</span>
                    </motion.div>
                    
                    <motion.h1
                        variants={itemVariants}
                        className="mb-4 text-4xl font-extrabold tracking-tight text-zinc-100 md:text-6xl lg:text-7xl font-mono"
                    >
                        <span className="text-zinc-500">{"user@host:~ $"}</span>{" "}
                        <span className="text-[#00FF41]">
                            {text}
                            <span className={cursorVisible ? "opacity-100" : "opacity-0"}>_</span>
                        </span>
                    </motion.h1>
                    
                    <motion.h3
                        variants={itemVariants}
                        className="mb-6 text-xl font-medium text-zinc-400 md:text-3xl font-mono"
                    >
                        &gt; Full Stack Software Engineer
                    </motion.h3>
                    
                    <motion.p
                        variants={itemVariants}
                        className="mx-auto mb-8 max-w-2xl text-base leading-relaxed text-zinc-500 md:mx-0 font-mono"
                    >
                        // I engineer robust, scalable, and user-centric web applications.
                        <br />
                        // Passionate about solving complex system design challenges.
                    </motion.p>

                    <motion.div
                        variants={itemVariants}
                        className="mb-10 flex flex-col items-center justify-center gap-5 sm:flex-row md:justify-start"
                    >
                        <motion.a
                            whileHover={{
                                scale: 1.02,
                                boxShadow: "0px 0px 15px rgba(0, 255, 65, 0.4)",
                            }}
                            whileTap={{ scale: 0.98 }}
                            href="https://drive.google.com/file/d/1cpOm7HtzcNkGzItXYykhO_tIySzdpsvy/view?usp=sharing"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-2 border border-[#00FF41] bg-[#00FF41]/10 px-8 py-4 font-mono font-bold text-[#00FF41] transition-all hover:bg-[#00FF41] hover:text-black"
                        >
                            <Download size={20} />
                            ACCESS_RESUME.exe
                        </motion.a>
                        <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                            <Link
                                href="#contact"
                                className="inline-block border border-zinc-700 bg-zinc-900 px-8 py-4 font-mono font-bold text-zinc-300 transition-colors hover:border-zinc-500 hover:text-white"
                            >
                                ./contact.sh
                            </Link>
                        </motion.div>
                    </motion.div>

                    <motion.div
                        variants={itemVariants}
                        className="flex flex-wrap items-center justify-center gap-3 md:justify-start"
                    >
                        <SocialLink href="https://github.com/mkamrul9" label="GitHub" icon={<SiGithub size={14} />} />
                        <SocialLink
                            href="https://www.linkedin.com/in/md-kamrul-islam9"
                            label="LinkedIn"
                            icon={<FaLinkedinIn size={14} />}
                        />
                        <SocialLink
                            href="https://leetcode.com/u/Kamrul19/"
                            label="LeetCode"
                            icon={<SiLeetcode size={14} />}
                        />
                        <SocialLink
                            href="https://codeforces.com/profile/blue9"
                            label="Codeforces"
                            icon={<SiCodeforces size={14} />}
                        />
                        <SocialLink
                            href="https://www.facebook.com/kamrul.islam.648172/"
                            label="Facebook"
                            icon={<FaFacebookF size={14} />}
                        />
                    </motion.div>
                </motion.div>

                <motion.div
                    className="z-10 flex flex-1 justify-center md:justify-end"
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.8 }}
                >
                    <div className="relative h-72 w-72 md:h-96 md:w-96 p-2 border border-[#00FF41]/30 bg-[#050505]">
                        <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-[#00FF41]"></div>
                        <div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-[#00FF41]"></div>
                        <div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-[#00FF41]"></div>
                        <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-[#00FF41]"></div>
                        <div className="relative h-full w-full overflow-hidden grayscale hover:grayscale-0 transition-all duration-500">
                            <Image
                                src="/profilepic.jpeg"
                                alt="Kamrul Islam"
                                fill
                                className="object-cover opacity-80 mix-blend-screen"
                                sizes="(max-width: 768px) 18rem, 24rem"
                                priority
                            />
                        </div>
                    </div>
                </motion.div>
            </div>
        </section>
    );
}

function SocialLink({
    href,
    label,
    icon,
}: {
    href: string;
    label: string;
    icon: ReactNode;
}) {
    return (
        <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 border border-zinc-800 bg-[#0a0a0a] px-3 py-1.5 text-xs font-mono font-semibold text-zinc-400 transition-colors hover:border-[#00FF41] hover:text-[#00FF41]"
        >
            {icon}
            {label}
        </a>
    );
}
