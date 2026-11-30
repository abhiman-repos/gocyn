import type { Metadata } from "next";
import CareerClient from "./CareerClient";

export const metadata: Metadata = {
  title: "Internships and jobs | Gocyn Career Center",
  description: "Explore internships and jobs on Gocyn. Review the requirements and apply when eligible.",
  alternates: { canonical: "/career" },
};

export default function CareerPage() {
  return <CareerClient />;
}
