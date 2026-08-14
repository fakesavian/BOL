import type { Metadata } from "next";
import BolExperience from "./BolExperience";


export const metadata: Metadata = {
  title: "BOL — The Operating Network for Bakken Logistics",
  description:
    "A functional product demo connecting Bakken workforce, operational intelligence and transportation capacity.",
};

export default function Home() {
  return <BolExperience />;
}
