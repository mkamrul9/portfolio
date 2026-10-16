import About from "@/components/About";
import BlogComingSoon from "@/components/BlogComingSoon";
import Contact from "@/components/Contact";
import Experience from "@/components/Experience";
import Footer from "@/components/Footer";
import Hero from "@/components/Hero";
import Navbar from "@/components/Navbar";
import Projects from "@/components/Projects";
import LessonsLearned from "@/components/LessonsLearned";

export default function Home() {
  return (
    <>
      <Navbar />
      <main id="main-content">
        <Hero />
        <Projects />
        <LessonsLearned />
        <About />
        <Experience />
        <BlogComingSoon />
        <Contact />
      </main>
      <Footer />
    </>
  );
}
