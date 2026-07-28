"use client";

import Link from "next/link";
import {
  Briefcase,
  FileText,
  FolderPlus,
  ListChecks,
  NotebookPen,
  UserPlus,
  type LucideIcon,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Card } from "@/components/ui/card";
import { useRole } from "@/hooks/use-role";

interface Action {
  href: string;
  icon: LucideIcon;
  label: string;
  hint: string;
  staffOnly?: boolean;
}

const ACTIONS: Action[] = [
  { href: "/clients", icon: UserPlus, label: "New Client", hint: "Add a company to your CRM", staffOnly: true },
  { href: "/deals", icon: Briefcase, label: "New Deal", hint: "Start tracking an opportunity", staffOnly: true },
  { href: "/projects", icon: FolderPlus, label: "New Project", hint: "Spin up a project and assign work" },
  { href: "/invoices/new", icon: FileText, label: "Create Invoice", hint: "Bill a client and track payment", staffOnly: true },
  { href: "/tasks", icon: ListChecks, label: "New Task", hint: "Capture something to do" },
  { href: "/notes", icon: NotebookPen, label: "Add Note", hint: "Jot down a quick note" },
];

export default function QuickActionsPage() {
  const { isEmployee } = useRole();
  const actions = ACTIONS.filter((a) => !(a.staffOnly && isEmployee));

  return (
    <div className="space-y-6">
      <PageHeader title="Quick Actions" subtitle="Jump straight into the things you do most." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {actions.map((a) => {
          const Icon = a.icon;
          return (
            <Link key={a.href} href={a.href}>
              <Card className="flex items-center gap-4 p-5 transition-colors hover:border-brand/40 hover:bg-brand/5">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand">
                  <Icon className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="font-medium">{a.label}</p>
                  <p className="truncate text-sm text-muted-foreground">{a.hint}</p>
                </div>
              </Card>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
