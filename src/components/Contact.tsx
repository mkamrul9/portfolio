"use client";

import { useRef, useState, type FormEvent } from "react";
import {
    CircleCheck,
    LoaderCircle,
    Send,
    TerminalSquare,
    Phone,
    Mail
} from "lucide-react";
import { motion } from "framer-motion";

export default function Contact() {
    const formRef = useRef<HTMLFormElement>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [submitStatus, setSubmitStatus] = useState<"idle" | "success">(
        "idle",
    );

    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        if (!formRef.current) return;

        setIsSubmitting(true);
        setSubmitStatus("idle");

        const formData = new FormData(formRef.current);
        
        // IMPORTANT: Replace this placeholder with your actual Web3Forms access key
        formData.append("access_key", "YOUR_WEB3FORMS_ACCESS_KEY_HERE");

        try {
            const response = await fetch("https://api.web3forms.com/submit", {
                method: "POST",
                body: formData
            });
            
            const data = await response.json();

            if (data.success) {
                setSubmitStatus("success");
                formRef.current.reset();
            } else {
                console.error("Web3Forms Error:", data);
                // We'll just reset status for now on error
                setSubmitStatus("idle");
            }
        } catch (error) {
            console.error("Fetch Error:", error);
            setSubmitStatus("idle");
        } finally {
            setIsSubmitting(false);
            setTimeout(() => setSubmitStatus("idle"), 5000);
        }
    };

    return (
        <section id="contact" className="relative overflow-hidden bg-[#050505] py-24 border-t border-[#00FF41]/20">
            <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    className="mb-12 text-center"
                >
                    <h2 className="text-4xl font-extrabold tracking-tight text-zinc-100 sm:text-5xl font-mono uppercase">
                        <span className="text-[#00FF41]">Ping</span> Me<span className="animate-pulse text-[#00FF41]">_</span>
                    </h2>
                    <p className="mx-auto mt-4 max-w-2xl text-sm text-zinc-400 font-mono">
                        // Have a project in mind or just want to say hi? Initiate a secure connection below.
                    </p>
                </motion.div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    <motion.div
                        initial={{ opacity: 0, x: -20 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        viewport={{ once: true }}
                        className="md:col-span-1 space-y-4"
                    >
                        <div className="border border-[#00FF41]/20 bg-[#0a0a0a] p-6 h-full flex flex-col justify-center">
                            <h3 className="text-xl font-bold text-zinc-100 mb-6 font-mono border-b border-[#00FF41]/30 pb-2">
                                <TerminalSquare size={18} className="inline mr-2 text-[#00FF41]" />
                                contact_info
                            </h3>
                            <div className="space-y-6">
                                <div className="flex items-start gap-4">
                                    <div className="p-2 border border-[#00FF41]/30 bg-[#00FF41]/10 text-[#00FF41]">
                                        <Phone size={18} />
                                    </div>
                                    <div>
                                        <p className="text-xs text-zinc-500 font-mono uppercase mb-1">Phone</p>
                                        <p className="text-sm text-zinc-200 font-mono">+88 01736635727</p>
                                    </div>
                                </div>
                                <div className="flex items-start gap-4">
                                    <div className="p-2 border border-[#00FF41]/30 bg-[#00FF41]/10 text-[#00FF41]">
                                        <Mail size={18} />
                                    </div>
                                    <div>
                                        <p className="text-xs text-zinc-500 font-mono uppercase mb-1">Email</p>
                                        <a href="mailto:mdkamrulislam.dev@gmail.com" className="text-sm text-[#00FF41] hover:underline font-mono break-all">
                                            mdkamrulislam.dev@gmail.com
                                        </a>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0, x: 20 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        viewport={{ once: true }}
                        className="md:col-span-2 border border-[#00FF41]/20 bg-[#0a0a0a] p-6 shadow-xl relative"
                    >
                        <div className="absolute top-0 left-0 right-0 bg-[#00FF41]/10 px-4 py-2 text-xs text-[#00FF41] font-mono border-b border-[#00FF41]/20 flex justify-between">
                            <span>message_protocol.sh</span>
                            <span>[Terminal]</span>
                        </div>
                        <form ref={formRef} onSubmit={handleSubmit} className="space-y-6 pt-10">
                            <div>
                                <label
                                    htmlFor="user_name"
                                    className="mb-1.5 block text-xs font-semibold tracking-wider text-[#00FF41] font-mono"
                                >
                                    &gt; ENTER_NAME:
                                </label>
                                <input
                                    type="text"
                                    id="user_name"
                                    name="user_name"
                                    required
                                    className="w-full rounded-none border border-zinc-700 bg-[#050505] px-4 py-3 text-zinc-100 outline-none transition-all focus:border-[#00FF41] focus:ring-1 focus:ring-[#00FF41] font-mono text-sm"
                                    placeholder="Guest"
                                />
                            </div>
                            <div>
                                <label
                                    htmlFor="user_email"
                                    className="mb-1.5 block text-xs font-semibold tracking-wider text-[#00FF41] font-mono"
                                >
                                    &gt; ENTER_EMAIL:
                                </label>
                                <input
                                    type="email"
                                    id="user_email"
                                    name="user_email"
                                    required
                                    className="w-full rounded-none border border-zinc-700 bg-[#050505] px-4 py-3 text-zinc-100 outline-none transition-all focus:border-[#00FF41] focus:ring-1 focus:ring-[#00FF41] font-mono text-sm"
                                    placeholder="guest@network.local"
                                />
                            </div>
                            <div>
                                <label
                                    htmlFor="message"
                                    className="mb-1.5 block text-xs font-semibold tracking-wider text-[#00FF41] font-mono"
                                >
                                    &gt; ENTER_MESSAGE:
                                </label>
                                <textarea
                                    id="message"
                                    name="message"
                                    required
                                    rows={4}
                                    className="w-full resize-none rounded-none border border-zinc-700 bg-[#050505] px-4 py-3 text-zinc-100 outline-none transition-all focus:border-[#00FF41] focus:ring-1 focus:ring-[#00FF41] font-mono text-sm"
                                    placeholder="Type your transmission here..."
                                ></textarea>
                            </div>

                            <button
                                type="submit"
                                disabled={isSubmitting}
                                className="flex w-full items-center justify-center gap-2 rounded-none border border-[#00FF41] bg-[#00FF41]/10 px-5 py-3.5 font-mono font-bold text-[#00FF41] transition-all hover:bg-[#00FF41] hover:text-[#050505] disabled:cursor-not-allowed disabled:opacity-70"
                            >
                                {isSubmitting ? (
                                    <LoaderCircle size={20} className="animate-spin" />
                                ) : (
                                    <Send size={20} />
                                )}
                                {isSubmitting ? "TRANSMITTING..." : "./SEND_MESSAGE"}
                            </button>

                            {submitStatus === "success" && (
                                <motion.div
                                    initial={{ opacity: 0, y: -10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    className="flex items-center gap-2 border border-[#00FF41] bg-[#00FF41]/10 p-4 font-mono text-sm text-[#00FF41]"
                                >
                                    <CircleCheck size={20} />
                                    [SUCCESS] Transmission received. Connection established.
                                </motion.div>
                            )}
                        </form>
                    </motion.div>
                </div>
            </div>
        </section>
    );
}
