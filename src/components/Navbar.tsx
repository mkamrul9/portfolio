"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Menu, X } from "lucide-react";
import Shirt from "./Shirt";
import ThemeToggle from "./ThemeToggle";

const links = [
  { name: "Projects", href: "#projects" },
  { name: "About", href: "#about" },
  { name: "Experience", href: "#experience" },
  { name: "Skills", href: "#skills" },
  { name: "Blog", href: "/blog" },
];
export default function Navbar() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [active, setActive] = useState("#home");
  const current = pathname?.startsWith("/blog") ? "/blog" : active;
  // At home a bare #name only scrolls. With "/" in front, a visitor whose link
  // came with extras (Facebook adds some) would load the whole page again.
  const to = (href: string) => (href.startsWith("#") && pathname !== "/" ? `/${href}` : href);
  useEffect(() => {
    const sections = [
      "home",
      "about",
      "contact",
      "projects",
      "experience",
      "skills",
      "blog",
    ];
    const update = () => {
      // The current section is the last one to have passed under the header.
      let current = "#home";
      let nearest = -Infinity;
      for (const id of sections) {
        const top = document.getElementById(id)?.getBoundingClientRect().top;
        if (top !== undefined && top <= 160 && top > nearest) {
          nearest = top;
          current = `#${id}`;
        }
      }
      setActive(current);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);
  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, []);
  return (
    <header className="site-header">
      <nav aria-label="Main navigation" className="wrap nav-inner">
        <a
          href={to("#home")}
          className="brand"
          aria-label="Kamrul Islam home"
          onClick={() => setIsOpen(false)}
        >
          <Shirt number={9} />
          <span>Kamrul Islam</span>
        </a>
        <div className="desktop-nav">
          {links.map((link) => (
            <a
              key={link.href}
              href={to(link.href)}
              aria-current={current === link.href ? "location" : undefined}
            >
              {link.name}
            </a>
          ))}
        </div>
        <div className="nav-actions">
          <ThemeToggle />
          <a className="nav-contact" href={to("#contact")}>
            Get in touch <ArrowUpRight size={16} aria-hidden="true" />
          </a>
        </div>
        <button
          className="menu-toggle"
          aria-label={isOpen ? "Close menu" : "Open menu"}
          aria-expanded={isOpen}
          aria-controls="mobile-navigation"
          onClick={() => setIsOpen(!isOpen)}
        >
          {isOpen ? <X size={23} /> : <Menu size={23} />}
        </button>
        {isOpen && (
          <div className="mobile-nav" id="mobile-navigation">
            {[...links, { name: "Contact", href: "#contact" }].map((link) => (
              <a
                key={link.href}
                href={to(link.href)}
                aria-current={current === link.href ? "location" : undefined}
                onClick={() => setIsOpen(false)}
              >
                {link.name}
                <ArrowUpRight size={20} aria-hidden="true" />
              </a>
            ))}
          </div>
        )}
      </nav>
    </header>
  );
}
