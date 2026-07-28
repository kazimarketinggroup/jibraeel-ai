import { MessagesSquare } from "lucide-react";
import { ComingSoon } from "@/components/shared/coming-soon";

export default function LiveChatPage() {
  return (
    <ComingSoon
      title="Live Chat"
      subtitle="Chat with the Jibraeel.ai team in real time."
      icon={MessagesSquare}
      note="Live chat is coming soon. Reach us by email in the meantime."
    />
  );
}
