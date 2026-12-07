import { Hero } from "../components/home/Hero";
import { PortfolioIntro } from "../components/home/PortfolioIntro";
import { BuildStatements } from "../components/home/BuildStatements";
import { WorkIndex } from "../components/home/WorkIndex";
import { Evidence } from "../components/home/Evidence";
import { PhilosophyStrip } from "../components/home/PhilosophyStrip";
import { Capabilities } from "../components/home/Capabilities";
import { Contributions } from "../components/home/Contributions";
import { ContactBand } from "../components/home/ContactBand";
import { usePageMeta } from "../lib/meta";

export default function Home() {
  usePageMeta({
    title: "Husain Bardanwala — Software Engineer | Intelligent Systems Builder",
    description:
      "Software engineer building full-stack products and AI-enabled systems. Four project case studies and a 1,095-match data study, documented with context, constraints, decisions and trade-offs.",
    path: "/",
  });

  return (
    <>
      <PortfolioIntro />
      <Hero />
      <BuildStatements />
      <WorkIndex />
      <Evidence />
      <PhilosophyStrip />
      <Capabilities />
      <Contributions />
      <ContactBand />
    </>
  );
}
