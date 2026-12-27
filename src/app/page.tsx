import Corners from "@/components/corners/Corners";
import Guide from "@/components/corners/Guide";
import Experience from "@/components/Experience";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import Notes from "@/components/Notes";
import Projects from "@/components/Projects";
import MatchStory from "@/components/match/MatchStory";

export default function Home() {
  return (
    <>
      <Navbar />
      <main id="main-content">
        <MatchStory />
        <div className="full-time pitch">
          <Corners />
          <Projects />
          <Experience />
          <Notes />
        </div>
      </main>
      <Guide />
      <Footer home />
    </>
  );
}
