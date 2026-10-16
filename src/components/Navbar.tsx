"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Menu, X } from "lucide-react";
import ThemeToggle from "./ThemeToggle";

const links = [
  { name: "Projects", href: "#projects" },
  { name: "About", href: "#about" },
  { name: "Experience", href: "#experience" },
  { name: "Blog", href: "/blog" },
];
export default function Navbar() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [active, setActive] = useState("#home");
  const current = pathname?.startsWith("/blog") ? "/blog" : active;
  useEffect(() => {
    const sections = [
      "home",
      "projects",
      "learning",
      "about",
      "skills",
      "experience",
      "blog",
      "contact",
    ];
    const update = () => {
      let current = "#home";
      for (const id of sections) {
        const section = document.getElementById(id);
        if (section && section.getBoundingClientRect().top <= 160)
          current =
            id === "skills"
              ? "#about"
              : id === "learning"
                ? "#projects"
                : `#${id}`;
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
          href="/#home"
          className="brand"
          aria-label="Kamrul Islam home"
          onClick={() => setIsOpen(false)}
        >
          <span className="brand-symbol">
            ki<span>.</span>
          </span>
          <span>Kamrul Islam</span>
        </a>
        <div className="desktop-nav">
          {links.map((link) => (
            <a
              key={link.href}
              href={link.href.startsWith("#") ? `/${link.href}` : link.href}
              aria-current={current === link.href ? "location" : undefined}
            >
              {link.name}
            </a>
          ))}
        </div>
        <div className="nav-actions">
          <ThemeToggle />
          <a className="nav-contact" href="/#contact">
            Get in touch <ArrowUpRight size={15} />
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
                href={link.href.startsWith("#") ? `/${link.href}` : link.href}
                aria-current={current === link.href ? "location" : undefined}
                onClick={() => setIsOpen(false)}
              >
                {link.name}
                <ArrowUpRight size={17} />
              </a>
            ))}
          </div>
        )}
      </nav>
    </header>
  );
}
