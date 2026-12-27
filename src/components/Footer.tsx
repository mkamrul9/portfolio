import { ArrowUp, ArrowUpRight, Mail } from "lucide-react";
import { CODEFORCES, EMAIL, GITHUB, LEETCODE, LINKEDIN, RESUME } from "@/data/links";
import "./footer.css";

const site = [
  { name: "The match", href: "/#home" },
  { name: "Projects", href: "/#projects" },
  { name: "Clubs", href: "/#experience" },
  { name: "Line-up", href: "/#skills" },
  { name: "Blog", href: "/blog" },
];
const away = [
  { name: "GitHub", href: GITHUB },
  { name: "LinkedIn", href: LINKEDIN },
  { name: "LeetCode", href: LEETCODE },
  { name: "Codeforces", href: CODEFORCES },
  { name: "Résumé", href: RESUME },
];

/** Where the ball hits the net, in the drawing's 1280 × 400. */
const HIT = [1150, 92];
/** A net of diamonds, dragged in towards the ball. */
const net = (() => {
  const pull = (x: number, y: number) => {
    const [dx, dy] = [HIT[0] - x, HIT[1] - y];
    // It gives least where it's tied to the bar and the post.
    const slack = Math.min(1, y / 80, Math.max(0, 1280 - x) / 90);
    const k = 0.46 * slack * Math.exp(-(dx * dx + dy * dy) / 9800);
    return `${Math.round(x + dx * k)} ${Math.round(y + dy * k)}`;
  };
  let d = "";
  for (const lean of [1, -1])
    for (let c = -400; c <= 1680; c += 32) {
      // Each strand runs from the bar to the ground, leaning 400 across.
      const at = (y: number) => pull(c + lean * (y - 200), y);
      const near = Math.abs(c + lean * (HIT[1] - 200) - HIT[0]) < 330;
      d += `M${at(0)}`;
      if (near) for (let y = 16; y < 400; y += 16) d += `L${at(y)}`;
      d += `L${at(400)}`;
    }
  return d;
})();

/** The page ends where the match does: with the ball in the far goal. */
/** `home`: the sections are on this very page, so its links only scroll. */
export default function Footer({ home = false }: { home?: boolean }) {
  const to = (href: string) => (home ? href.replace("/#", "#") : href);
  return (
    <footer className="site-footer">
      <div className="wrap">
        <div className="footer-top">
          <div className="footer-call">
            <h2>Full time. Fancy a game?</h2>
            <p>
              If you have something hard to build, or a team that needs one more,
              pass it to me.
            </p>
            <div className="footer-actions">
              <a className="button" href={`mailto:${EMAIL}`}>
                <Mail size={18} aria-hidden="true" /> {EMAIL}
              </a>
            </div>
          </div>
          <nav className="footer-links" aria-label="On this site">
            <h3>On this pitch</h3>
            <ul>
              {site.map(({ name, href }) => (
                <li key={name}>
                  <a href={to(href)}>{name}</a>
                </li>
              ))}
            </ul>
          </nav>
          <nav className="footer-links" aria-label="Elsewhere">
            <h3>Away games</h3>
            <ul>
              {away.map(({ name, href }) => (
                <li key={name}>
                  <a href={href} target="_blank" rel="noopener noreferrer">
                    {name} <ArrowUpRight size={15} aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <div className="footer-goal" aria-hidden="true">
          <p className="footer-name">Kamrul Islam</p>
          <svg
            className="footer-net"
            viewBox="0 0 1280 400"
            preserveAspectRatio="xMaxYMin slice"
          >
            <path d={net} />
          </svg>
          <div className="footer-ball">
            <svg viewBox="-17 -17 34 34">
              <defs>
                <radialGradient id="footer-ball" cx="0.36" cy="0.3" r="0.85">
                  <stop offset="0.45" stopColor="#fff" />
                  <stop offset="1" stopColor="#b9c3bd" />
                </radialGradient>
              </defs>
              <circle r="16" fill="url(#footer-ball)" />
              <path
                fill="#17200f"
                d="m0-7 6.700 4.900-2.600 7.800h-8.200l-2.600-7.800ZM-4-15.500h8l-4 3.500ZM14.600-6.500l1.200 7-3.800-3.300ZM10.500 12l-6.500 3.600 1.500-4.800ZM-10.500 12l5-1.200 1.500 4.800ZM-14.600-6.500l2.600 3.700-3.800 3.300Z"
              />
            </svg>
          </div>
        </div>
      </div>
      <div className="footer-foot">
        <div className="wrap">
          <p>© {new Date().getFullYear()} Kamrul Islam</p>
          <a className="quiet-link" href={to("/#home")}>
            Back to kick-off <ArrowUp size={15} aria-hidden="true" />
          </a>
        </div>
      </div>
    </footer>
  );
}
