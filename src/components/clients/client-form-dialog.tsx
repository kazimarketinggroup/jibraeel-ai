"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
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
import { useTeam } from "@/hooks/use-team";
import type { Client } from "@/lib/types";
import { useCreateClient, useUpdateClient } from "@/hooks/use-clients";

const schema = z.object({
  companyName: z.string().min(1, "Company name is required"),
  name: z.string().min(1, "Contact name is required"),
  email: z.string().email("Enter a valid email"),
  phone: z.string().optional(),
  website: z.string().optional(),
  address: z.string().optional(),
  status: z.enum(["active", "prospect", "archived"]),
  ownerId: z.string().optional(),
  notes: z.string().optional(),
});
type FormValues = z.infer<typeof schema>;

export function ClientFormDialog({
  open,
  onOpenChange,
  client,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  client?: Client;
}) {
  const create = useCreateClient();
  const update = useUpdateClient();
  const { data: team } = useTeam();
  const editing = !!client;

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { companyName: "", name: "", email: "", status: "active" },
  });

  useEffect(() => {
    if (!open) return;
    reset(
      client
        ? {
            companyName: client.companyName,
            name: client.name,
            email: client.email,
            phone: client.phone ?? "",
            website: client.website ?? "",
            address: client.address ?? "",
            status: client.status,
            ownerId: client.ownerId,
            notes: client.notes ?? "",
          }
        : { companyName: "", name: "", email: "", status: "active", ownerId: undefined }
    );
  }, [open, client, reset]);

  function onSubmit(values: FormValues) {
    if (editing && client) {
      update.mutate(
        { id: client.id, patch: values },
        {
          onSuccess: () => {
            toast.success("Client updated");
            onOpenChange(false);
          },
        }
      );
    } else {
      create.mutate(values, {
        onSuccess: () => {
          toast.success("Client added");
          onOpenChange(false);
        },
      });
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{editing ? "Edit client" : "New client"}</DialogTitle>
          <DialogDescription>
            {editing
              ? "Update this client's details."
              : "Add a client so you can link deals, tasks, and invoices to them."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="cl-company">Company name</Label>
            <Input id="cl-company" {...register("companyName")} placeholder="Northwind Labs" />
            {errors.companyName && (
              <p className="text-xs text-destructive">{errors.companyName.message}</p>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="cl-name">Contact name</Label>
              <Input id="cl-name" {...register("name")} placeholder="Rita Vasquez" />
              {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cl-email">Email</Label>
              <Input id="cl-email" type="email" {...register("email")} placeholder="rita@northwind.com" />
              {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="cl-phone">Phone</Label>
              <Input id="cl-phone" {...register("phone")} placeholder="+44 20 7946 0812" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cl-web">Website</Label>
              <Input id="cl-web" {...register("website")} placeholder="northwindlabs.com" />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cl-addr">Address</Label>
            <Input id="cl-addr" {...register("address")} placeholder="18 Finsbury Circus, London" />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Controller
                control={control}
                name="status"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="prospect">Prospect</SelectItem>
                      <SelectItem value="archived">Archived</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Account owner</Label>
              <Controller
                control={control}
                name="ownerId"
                render={({ field }) => (
                  <Select value={field.value ?? ""} onValueChange={field.onChange}>
                    <SelectTrigger>
                      <SelectValue placeholder="Unassigned" />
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
            <Label htmlFor="cl-notes">Notes</Label>
            <Textarea
              id="cl-notes"
              {...register("notes")}
              placeholder="Billing cadence, key contacts, preferences…"
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={create.isPending || update.isPending}>
              {editing ? "Save changes" : "Add client"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
