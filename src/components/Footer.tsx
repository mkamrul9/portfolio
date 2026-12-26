import { ArrowUp, ArrowUpRight } from "lucide-react";
export default function Footer() {
  return (
    <footer className="site-footer wrap">
      <span>© {new Date().getFullYear()} Kamrul Islam</span>
      <div>
        <a href="mailto:mdkamrulislam.dev@gmail.com">Email</a>
        <a
          href="https://github.com/mkamrul9"
          target="_blank"
          rel="noopener noreferrer"
        >
          GitHub <ArrowUpRight size={12} />
        </a>
        <a
          href="https://www.linkedin.com/in/md-kamrul-islam9"
          target="_blank"
          rel="noopener noreferrer"
        >
          LinkedIn <ArrowUpRight size={12} />
        </a>
        <a href="/#home">
          Replay the match <ArrowUp size={13} />
        </a>
      </div>
    </footer>
  );
}
