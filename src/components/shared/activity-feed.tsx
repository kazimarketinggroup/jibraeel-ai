"use client";

import { motion } from "framer-motion";
import {
  CheckCircle2,
  DollarSign,
  FileText,
  MessageSquare,
  Move,
  Plus,
  Trophy,
  UserPlus,
} from "lucide-react";
import type { Activity, ActivityType } from "@/lib/types";
import { relativeTime } from "@/lib/format";
import { EASE, cn } from "@/lib/utils";

const iconMap: Record<ActivityType, typeof Plus> = {
  deal_created: Plus,
  deal_moved: Move,
  deal_won: Trophy,
  task_created: Plus,
  task_completed: CheckCircle2,
  invoice_sent: FileText,
  invoice_paid: DollarSign,
  member_joined: UserPlus,
  comment_added: MessageSquare,
};

export function ActivityFeed({ activities }: { activities: Activity[] }) {
  return (
    <div className="space-y-1">
      {activities.map((a, i) => {
        const Icon = iconMap[a.type] ?? Plus;
        return (
          <motion.div
            key={a.id}
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.4, ease: EASE, delay: i * 0.04 }}
            className="flex items-start gap-3 rounded-xl px-2 py-2.5 transition-colors hover:bg-accent/50"
          >
            <div
              className={cn(
                "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-secondary",
                a.type === "deal_won" && "bg-success/10 text-success",
                a.type === "invoice_paid" && "bg-success/10 text-success"
              )}
            >
              <Icon className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm leading-snug">
                <span className="font-medium">{a.actorName}</span>{" "}
                <span className="text-muted-foreground">{a.message}</span>
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">{relativeTime(a.createdAt)}</p>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}
