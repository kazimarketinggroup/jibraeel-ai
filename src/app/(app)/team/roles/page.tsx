import { ShieldCheck } from "lucide-react";
import { ComingSoon } from "@/components/shared/coming-soon";

export default function RolesPage() {
  return (
    <ComingSoon
      title="Roles"
      subtitle="Define what owners, admins and employees can each do."
      icon={ShieldCheck}
      note="Custom roles are coming. Members already carry owner, admin and employee roles."
    />
  );
}
