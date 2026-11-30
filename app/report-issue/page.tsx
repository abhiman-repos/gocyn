import type { Metadata } from "next";
import ReportIssueForm from "./ReportIssueForm";

export const metadata: Metadata = { title: "Report a problem | Gocyn", description: "Tell the Gocyn support team about a problem." };

export default function ReportIssuePage() {
  return <ReportIssueForm />;
}
