import BlogComingSoon from "@/components/BlogComingSoon";
import Experience from "@/components/Experience";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import Projects from "@/components/Projects";
import MatchStory from "@/components/match/MatchStory";

export default function Home() {
  return (
    <>
      <Navbar />
      <main id="main-content">
        <MatchStory />
        <div className="full-time pitch">
          <Projects />
          <Experience />
          <BlogComingSoon />
        </div>
      </main>
      <Footer />
    </>
  );
}
