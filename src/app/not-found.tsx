import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
export default function NotFound() {
  return (
    <>
      <Navbar />
      <main id="main-content" className="pitch">
        <div className="wrap inner-page">
          <h1>Out of play</h1>
          <p className="page-lead">
            This page doesn’t exist, or it has moved. The projects are still
            where they were.
          </p>
          <div className="detail-actions">
            <Link href="/#projects" className="button">
              <ArrowLeft size={18} aria-hidden="true" /> See the projects
            </Link>
            <Link href="/" className="quiet-link">
              Back to kick-off
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
