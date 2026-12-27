import { ArrowUp, ArrowUpRight } from "lucide-react";

/** The page ends where a pitch does: at the far goal. */
export default function Footer() {
  return (
    <footer className="site-footer pitch">
      <nav aria-label="Elsewhere">
        <a className="quiet-link" href="mailto:mdkamrulislam.dev@gmail.com">
          Email
        </a>
        <a
          className="quiet-link"
          href="https://github.com/mkamrul9"
          target="_blank"
          rel="noopener noreferrer"
        >
          GitHub <ArrowUpRight size={15} aria-hidden="true" />
        </a>
        <a
          className="quiet-link"
          href="https://www.linkedin.com/in/md-kamrul-islam9"
          target="_blank"
          rel="noopener noreferrer"
        >
          LinkedIn <ArrowUpRight size={15} aria-hidden="true" />
        </a>
        <a className="quiet-link" href="/#home">
          Replay the match <ArrowUp size={15} aria-hidden="true" />
        </a>
      </nav>
      <p>© {new Date().getFullYear()} Kamrul Islam</p>
      <svg className="goalmouth" viewBox="0 -56 760 306" aria-hidden="true">
        <path d="M78 250V2.500h604V250M242.500 250v-82.500h275V250M270.600 2.500a137 137 0 0 1 218.800 0" />
        <circle className="spot" cx="380" cy="85" r="7" />
      </svg>
      <div className="goal-line" aria-hidden="true" />
    </footer>
  );
}
