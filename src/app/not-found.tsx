import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
export default function NotFound() {
  return (
    <>
      <Navbar />
      <main id="main-content" className="wrap blog-page">
        <p className="eyebrow">404 / PAGE NOT FOUND</p>
        <h1>Let’s get you back.</h1>
        <p>
          This page doesn’t exist. There’s plenty of work to explore on the
          portfolio.
        </p>
        <Link
          href="/#projects"
          className="button button-primary"
          style={{ marginTop: "28px" }}
        >
          <ArrowLeft size={16} /> Explore the projects
        </Link>
      </main>
      <Footer />
    </>
  );
}
