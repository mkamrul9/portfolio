"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Menu, X, Terminal } from "lucide-react";
import { motion } from "framer-motion";

const NAV_LINKS = [
    { name: "home", href: "#home" },
    { name: "about", href: "#about" },
    { name: "skills", href: "#skills" },
    { name: "projects", href: "#projects" },
    { name: "experience", href: "#experience" },
    { name: "contact", href: "#contact" },
];

export default function Navbar() {
    const [isOpen, setIsOpen] = useState(false);
    const [active, setActive] = useState("#home");

    useEffect(() => {
        const sectionIds = NAV_LINKS.map((link) => link.href.slice(1));

        const syncFromHash = () => {
            if (window.location.hash) {
                setActive(window.location.hash);
            }
        };

        const updateActiveByScroll = () => {
            const scrollY = window.scrollY;
            const offset = 120;

            let current = "#home";
            for (const id of sectionIds) {
                const section = document.getElementById(id);
                if (!section) {
                    continue;
                }

                if (scrollY >= section.offsetTop - offset) {
                    current = `#${id}`;
                }
            }

            setActive(current);
        };

        syncFromHash();
        updateActiveByScroll();
        window.addEventListener("hashchange", syncFromHash);
        window.addEventListener("scroll", updateActiveByScroll, { passive: true });
        window.addEventListener("resize", updateActiveByScroll);

        return () => {
            window.removeEventListener("hashchange", syncFromHash);
            window.removeEventListener("scroll", updateActiveByScroll);
            window.removeEventListener("resize", updateActiveByScroll);
        };
    }, []);

    return (
        <nav className="fixed top-0 z-50 w-full border-b border-[#00FF41]/30 bg-[#050505]/90 shadow-sm backdrop-blur-md font-mono">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                <div className="flex h-16 items-center justify-between">
                    <motion.div
                        whileHover={{ scale: 1.04 }}
                        className="relative flex items-center gap-2 shrink-0 border border-[#00FF41]/50 bg-[#0a0a0a] px-3 py-1 text-xl font-bold text-[#00FF41]"
                    >
                        <Terminal size={18} />
                        kamrul islam
                    </motion.div>

                    <div className="hidden items-center gap-1 border border-zinc-800 bg-zinc-900/90 p-1 md:flex">
                        {NAV_LINKS.map((link) => (
                            <motion.div key={link.name} whileHover={{ y: -1 }}>
                                <Link
                                    href={link.href}
                                    onClick={() => setActive(link.href)}
                                    className={`relative px-4 py-1.5 text-xs uppercase font-bold transition-colors ${active === link.href
                                        ? "bg-[#00FF41] text-black"
                                        : "text-zinc-400 hover:text-[#00FF41]"
                                        }`}
                                >
                                    ./{link.name}
                                </Link>
                            </motion.div>
                        ))}
                    </div>

                    <div className="flex items-center md:hidden">
                        <button
                            onClick={() => setIsOpen(!isOpen)}
                            className="text-[#00FF41] hover:text-white focus:outline-none"
                            aria-label="Toggle menu"
                        >
                            {isOpen ? <X size={28} /> : <Menu size={28} />}
                        </button>
                    </div>
                </div>
            </div>

            {isOpen && (
                <motion.div
                    initial={{ opacity: 0, y: -12 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="border-b border-[#00FF41]/30 bg-[#050505] pb-4 md:hidden font-mono"
                >
                    <div className="flex flex-col items-center space-y-1 px-2 pt-2 pb-3 sm:px-3">
                        {NAV_LINKS.map((link) => (
                            <Link
                                key={link.name}
                                href={link.href}
                                onClick={() => {
                                    setActive(link.href);
                                    setIsOpen(false);
                                }}
                                className={`block w-full text-center px-3 py-2 text-sm uppercase font-bold transition-colors ${active === link.href
                                    ? "bg-[#00FF41] text-black"
                                    : "text-zinc-400 hover:text-[#00FF41] hover:bg-zinc-900"
                                    }`}
                            >
                                ./{link.name}
                            </Link>
                        ))}
                    </div>
                </motion.div>
            )}
        </nav>
    );
}
