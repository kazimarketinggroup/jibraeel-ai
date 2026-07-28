import { Notebook } from "lucide-react";
import { ComingSoon } from "@/components/shared/coming-soon";

export default function NotesPage() {
  return (
    <ComingSoon
      title="Notes"
      subtitle="Shared notes for your team and projects."
      icon={Notebook}
      note="A notes space is coming soon. Task comments cover quick notes for now."
    />
  );
}
