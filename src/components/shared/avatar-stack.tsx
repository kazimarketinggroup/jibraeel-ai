import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { initials, cn } from "@/lib/utils";
import type { TeamMember } from "@/lib/types";

interface AvatarStackProps {
  members: Pick<TeamMember, "id" | "name" | "avatarUrl">[];
  max?: number;
  size?: "sm" | "md";
  className?: string;
}

export function AvatarStack({ members, max = 4, size = "md", className }: AvatarStackProps) {
  const shown = members.slice(0, max);
  const extra = members.length - shown.length;
  const dim = size === "sm" ? "h-6 w-6" : "h-8 w-8";

  return (
    <div className={cn("flex -space-x-2", className)}>
      {shown.map((m) => (
        <Avatar key={m.id} className={cn(dim, "ring-2 ring-card")}>
          {m.avatarUrl && <AvatarImage src={m.avatarUrl} alt={m.name} />}
          <AvatarFallback>{initials(m.name)}</AvatarFallback>
        </Avatar>
      ))}
      {extra > 0 && (
        <div
          className={cn(
            dim,
            "flex items-center justify-center rounded-full bg-secondary text-[10px] font-semibold text-secondary-foreground ring-2 ring-card"
          )}
        >
          +{extra}
        </div>
      )}
    </div>
  );
}

export function MemberAvatar({
  member,
  size = "md",
}: {
  member: Pick<TeamMember, "name" | "avatarUrl">;
  size?: "sm" | "md" | "lg";
}) {
  const dim = size === "sm" ? "h-6 w-6" : size === "lg" ? "h-11 w-11" : "h-9 w-9";
  return (
    <Avatar className={dim}>
      {member.avatarUrl && <AvatarImage src={member.avatarUrl} alt={member.name} />}
      <AvatarFallback>{initials(member.name)}</AvatarFallback>
    </Avatar>
  );
}
