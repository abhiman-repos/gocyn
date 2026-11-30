import { permanentRedirect } from "next/navigation";

export default function LegacyMentorsPage() {
  permanentRedirect("/instructors");
}
