"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { TerminalSquare, MoveRight } from "lucide-react";
import { blogPosts } from "@/data/blogPosts";

export default function BlogComingSoon() {
    return (
        <section id="blog" className="relative overflow-hidden bg-[#050505] py-20 border-t border-[#00FF41]/20">
            <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
                <motion.div
                    initial={{ opacity: 0, y: 14 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    className="mb-8 rounded-none border border-[#00FF41]/30 bg-[#0a0a0a] p-8 text-center shadow-xl relative"
                >
                    <div className="absolute top-0 left-0 right-0 bg-[#00FF41]/10 px-4 py-1 text-xs text-[#00FF41] font-mono border-b border-[#00FF41]/20 text-left flex justify-between">
                        <span>sys_logs.exe</span>
                        <span>[Executing]</span>
                    </div>
                    
                    <div className="mx-auto mt-6 mb-4 inline-flex border border-[#00FF41]/30 bg-[#00FF41]/10 p-3 text-[#00FF41]">
                        <TerminalSquare size={20} />
                    </div>
                    <h2 className="text-2xl font-extrabold text-zinc-100 sm:text-3xl font-mono uppercase tracking-wide">
                        Latest <span className="text-[#00FF41]">System Logs</span>
                    </h2>
                    <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-zinc-400 font-mono">
                        // Engineering notes on system design, realtime collaboration, and practical full stack development.
                    </p>
                </motion.div>

                <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                    {blogPosts.map((post) => (
                        <motion.article
                            key={post.slug}
                            initial={{ opacity: 0, y: 18 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            className="rounded-none border border-zinc-800 bg-[#0a0a0a] p-5 transition-colors hover:border-[#00FF41]/50 group"
                        >
                            <div className="text-xs font-mono text-[#00FF41]/70">
                                [{post.publishedAt}] - {post.readTime}
                            </div>
                            <h3 className="mt-2 text-lg font-bold text-zinc-100 font-mono group-hover:text-[#00FF41] transition-colors">{post.title}</h3>
                            <p className="mt-2 text-sm text-zinc-400 font-mono">{post.summary}</p>
                            <Link
                                href={`/blog/${post.slug}`}
                                className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-[#00FF41] font-mono hover:underline"
                            >
                                ./read_log
                                <MoveRight size={14} className="group-hover:translate-x-1 transition-transform" />
                            </Link>
                        </motion.article>
                    ))}
                </div>

                <div className="mt-8 text-center">
                    <Link
                        href="/blog"
                        className="inline-flex rounded-none border border-[#00FF41] bg-[#00FF41]/10 px-6 py-2.5 text-sm font-bold font-mono text-[#00FF41] transition-all hover:bg-[#00FF41] hover:text-black uppercase"
                    >
                        cat ./all_logs.txt
                    </Link>
                </div>
            </div>
        </section>
    );
}
