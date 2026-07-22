"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm, Controller } from "react-hook-form";
import { z } from "zod";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DEAL_STAGES, type Deal } from "@/lib/types";
import { useTeam } from "@/hooks/use-team";
import { useRole } from "@/hooks/use-role";
import { useCreateDeal, useUpdateDeal } from "@/hooks/use-deals";

const schema = z.object({
  title: z.string().min(2, "Required"),
  company: z.string().min(1, "Required"),
  value: z.coerce.number().min(0, "Must be ≥ 0"),
  stage: z.enum(["lead", "qualified", "proposal", "negotiation", "won", "lost"]),
  ownerId: z.string().min(1),
  contactName: z.string().optional(),
  notes: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

export function DealFormDialog({
  open,
  onOpenChange,
  deal,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  deal?: Deal;
}) {
  const create = useCreateDeal();
  const { data: team } = useTeam();
  const { currentUser } = useRole();
  const update = useUpdateDeal();
  const editing = !!deal;

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: "",
      company: "",
      value: 0,
      stage: "lead",
      ownerId: "",
    },
  });

  useEffect(() => {
    if (open) {
      reset(
        deal
          ? {
              title: deal.title,
              company: deal.company,
              value: deal.value,
              stage: deal.stage,
              ownerId: deal.ownerId,
              contactName: deal.contactName,
              notes: deal.notes,
            }
          : { title: "", company: "", value: 0, stage: "lead", ownerId: currentUser.id }
      );
    }
  }, [open, deal, reset, currentUser.id]);

  function onSubmit(values: FormValues) {
    if (editing && deal) {
      update.mutate(
        { id: deal.id, patch: values },
        {
          onSuccess: () => {
            toast.success("Deal updated");
            onOpenChange(false);
          },
        }
      );
    } else {
      create.mutate(values, {
        onSuccess: () => {
          toast.success("Deal created");
          onOpenChange(false);
        },
      });
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{editing ? "Edit deal" : "New deal"}</DialogTitle>
          <DialogDescription>
            {editing ? "Update the details of this deal." : "Add a deal to your pipeline."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="title">Title</Label>
            <Input id="title" {...register("title")} placeholder="Enterprise rollout" />
            {errors.title && <p className="text-xs text-destructive">{errors.title.message}</p>}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="company">Company</Label>
              <Input id="company" {...register("company")} placeholder="Acme Inc." />
              {errors.company && <p className="text-xs text-destructive">{errors.company.message}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="value">Value ($)</Label>
              <Input id="value" type="number" {...register("value")} placeholder="10000" />
              {errors.value && <p className="text-xs text-destructive">{errors.value.message}</p>}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Stage</Label>
              <Controller
                control={control}
                name="stage"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {DEAL_STAGES.map((s) => (
                        <SelectItem key={s.id} value={s.id}>
                          {s.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Owner</Label>
              <Controller
                control={control}
                name="ownerId"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {(team ?? []).filter((m) => m.status === "active").map((m) => (
                        <SelectItem key={m.id} value={m.id}>
                          {m.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="contactName">Contact name</Label>
            <Input id="contactName" {...register("contactName")} placeholder="Jane Doe" />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="notes">Notes</Label>
            <Textarea id="notes" {...register("notes")} placeholder="Context, next steps…" />
          </div>

          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={create.isPending || update.isPending}>
              {editing ? "Save changes" : "Create deal"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
