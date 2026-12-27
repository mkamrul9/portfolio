"use client";
import { useState } from "react";
import { ArrowUpRight, Check, Copy } from "lucide-react";
import { EMAIL as email } from "@/data/links";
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
    <div className="contact-block">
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
  );
}
