import { AboutIntro } from "../components/about/AboutIntro";
import { FactsRow } from "../components/about/FactsRow";
import { PathSection } from "../components/about/PathSection";
import { usePageMeta } from "../lib/meta";

/**
 * /about — who I am (intro + system flow), profile facts, and the dated path
 * of the work through to what comes next. No biography beyond the approved
 * owner facts; the engineering process lives on /engineering.
 */
export default function AboutPage() {
  usePageMeta({
    title: "About — Husain Bardanwala",
    description:
      "Who Husain Bardanwala is: computer engineering at SVIT, the path from a first build to leading a hackathon team, and the software engineering internship he is seeking next.",
    path: "/about",
  });

  return (
    <>
      <AboutIntro />
      <FactsRow />
      <PathSection />
    </>
  );
}
