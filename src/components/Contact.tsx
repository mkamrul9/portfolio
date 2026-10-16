"use client";
import { useState } from "react";
import { ArrowUpRight, Check, Copy } from "lucide-react";
const email = "mdkamrulislam.dev@gmail.com";
export default function Contact() {
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "error">(
    "idle",
  );
  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(email);
      setCopyStatus("copied");
    } catch {
      setCopyStatus("error");
    }
  };
  return (
    <section id="contact" className="contact-section">
      <div className="wrap contact-inner">
        <div>
          <p className="eyebrow">06 / GET IN TOUCH</p>
          <h2>Got a good problem?</h2>
        </div>
        <div>
          <div className="contact-actions">
            <a href={`mailto:${email}`} className="contact-email">
              {email}
              <ArrowUpRight size={24} />
            </a>
            <button
              type="button"
              onClick={copyEmail}
              className="copy-email"
              aria-label={
                copyStatus === "copied" ? "Email copied" : "Copy email address"
              }
            >
              {copyStatus === "copied" ? (
                <Check size={18} />
              ) : (
                <Copy size={18} />
              )}
            </button>
          </div>
          <p role="status" className="copy-status">
            {copyStatus === "copied"
              ? "Email address copied."
              : copyStatus === "error"
                ? "Copy unavailable. Select the address or use the email link."
                : ""}
          </p>
        </div>
      </div>
    </section>
  );
}
