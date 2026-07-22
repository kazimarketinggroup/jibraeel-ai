"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  Building2,
  CreditCard,
  KeyRound,
  ShieldAlert,
  UserCircle,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ProgressBar } from "@/components/shared/progress-bar";
import { LogoDropzone } from "@/components/shared/logo-dropzone";
import { ProfilePicture } from "@/components/settings/profile-picture";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { RoleLockedBanner } from "@/components/shared/role-locked-banner";
import { ProviderButtons, hasProviders } from "@/components/auth/provider-buttons";
import { useCompanyStore } from "@/store/company-store";
import { useUpdateOrganization, useUploadLogo } from "@/hooks/use-organization";
import { useRole } from "@/hooks/use-role";
import type { Role } from "@/lib/types";
import { cn } from "@/lib/utils";

type TabId = "profile" | "company" | "auth" | "billing" | "danger";
const TABS: { id: TabId; label: string; icon: typeof UserCircle; roles: Role[] }[] = [
  { id: "profile", label: "Profile", icon: UserCircle, roles: ["admin", "employee"] },
  { id: "company", label: "Company", icon: Building2, roles: ["admin"] },
  { id: "auth", label: "Authentication", icon: KeyRound, roles: ["admin", "employee"] },
  { id: "billing", label: "Billing", icon: CreditCard, roles: ["admin"] },
  { id: "danger", label: "Danger Zone", icon: ShieldAlert, roles: ["admin"] },
];

export default function SettingsPage() {
  const { role, isAdmin, currentUser } = useRole();
  const company = useCompanyStore();
  const updateOrg = useUpdateOrganization();
  const uploadLogo = useUploadLogo();

  // Edited locally, saved on "Save changes".
  const [companyName, setCompanyName] = useState(company.name);
  useEffect(() => setCompanyName(company.name), [company.name]);
  const visibleTabs = TABS.filter((t) => t.roles.includes(role));
  const [tab, setTab] = useState<TabId>("profile");
  const [confirmDelete, setConfirmDelete] = useState(false);

  const active = visibleTabs.some((t) => t.id === tab) ? tab : "profile";

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        subtitle={isAdmin ? "Manage your workspace and account." : "Manage your personal account."}
      />

      <div className="grid gap-8 lg:grid-cols-[220px_1fr]">
        {/* vertical tabs */}
        <nav className="flex gap-1 overflow-x-auto lg:flex-col lg:overflow-visible">
          {visibleTabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={cn(
                "flex shrink-0 items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors",
                active === t.id ? "bg-accent text-foreground" : "text-muted-foreground hover:bg-accent/50",
                t.id === "danger" && "text-danger"
              )}
            >
              <t.icon className="h-4 w-4" />
              {t.label}
            </button>
          ))}
        </nav>

        <div className="min-w-0">
          {active === "profile" && (
            <Card>
              <CardHeader>
                <CardTitle>Profile</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <ProfilePicture />
                <Separator />
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="pname">Full name</Label>
                    <Input id="pname" defaultValue={currentUser.name} />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="pemail">Email</Label>
                    <Input id="pemail" type="email" defaultValue={currentUser.email} />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="ptitle">Job title</Label>
                  <Input id="ptitle" placeholder="Account Executive" />
                </div>
                <div className="flex justify-end">
                  <Button onClick={() => toast.success("Profile saved")}>Save changes</Button>
                </div>
              </CardContent>
            </Card>
          )}

          {active === "company" && isAdmin && (
            <Card>
              <CardHeader>
                <CardTitle>Company</CardTitle>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="space-y-1.5">
                  <Label htmlFor="cname">Company name</Label>
                  <Input
                    id="cname"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Company logo</Label>
                  <p className="text-xs text-muted-foreground">
                    Used on your invoices and branded pages.
                  </p>
                  <LogoDropzone
                    value={company.logoDataUrl}
                    busy={uploadLogo.isPending}
                    onFile={(file) =>
                      uploadLogo.mutate(file, {
                        onSuccess: () => toast.success("Logo uploaded"),
                        onError: (err) =>
                          toast.error(
                            err instanceof Error ? err.message : "Could not upload the logo"
                          ),
                      })
                    }
                    onClear={() => updateOrg.mutate({ logoUrl: null })}
                  />
                </div>
                <div className="flex justify-end">
                  <Button
                    disabled={updateOrg.isPending}
                    onClick={() =>
                      updateOrg.mutate(
                        { name: companyName },
                        { onSuccess: () => toast.success("Company updated") }
                      )
                    }
                  >
                    Save changes
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {active === "auth" && (
            <Card>
              <CardHeader>
                <CardTitle>Authentication</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {hasProviders && (
                  <>
                    <div>
                      <p className="mb-3 text-sm font-medium">Connected accounts</p>
                      <ProviderButtons />
                    </div>
                    <Separator />
                  </>
                )}
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium">Two-factor authentication</p>
                    <p className="text-xs text-muted-foreground">Add an extra layer of security.</p>
                  </div>
                  <Switch />
                </div>
                <Separator />
                <div className="space-y-3">
                  <p className="text-sm font-medium">Change password</p>
                  <Input type="password" placeholder="Current password" />
                  <Input type="password" placeholder="New password" />
                  <div className="flex justify-end">
                    <Button variant="outline" onClick={() => toast.success("Password updated")}>
                      Update password
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {active === "billing" && isAdmin && (
            <div className="space-y-6">
              <Card>
                <CardHeader className="flex-row items-center justify-between">
                  <CardTitle>Current plan</CardTitle>
                  <Badge variant="success">Pro</Badge>
                </CardHeader>
                <CardContent className="space-y-5">
                  <div className="flex items-end gap-1">
                    <span className="text-3xl font-bold tabular-nums">$24</span>
                    <span className="mb-1 text-sm text-muted-foreground">/seat/mo · billed yearly</span>
                  </div>
                  <div>
                    <div className="mb-1.5 flex justify-between text-sm">
                      <span className="text-muted-foreground">Seats used</span>
                      <span className="font-medium tabular-nums">6 / 10</span>
                    </div>
                    <ProgressBar value={60} />
                  </div>
                  <div className="flex gap-2">
                    <Button onClick={() => toast.info("Redirecting to billing portal…")}>
                      Manage billing
                    </Button>
                    <Button variant="outline">Add seats</Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {active === "danger" && isAdmin && (
            <Card className="border-danger/30">
              <CardHeader>
                <CardTitle className="text-danger">Danger Zone</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <RoleLockedBanner message="These actions are permanent and cannot be undone." />
                <div className="flex items-center justify-between rounded-xl border border-danger/20 p-4">
                  <div>
                    <p className="text-sm font-medium">Delete workspace</p>
                    <p className="text-xs text-muted-foreground">
                      Permanently delete {company.name} and all its data.
                    </p>
                  </div>
                  <Button variant="destructive" onClick={() => setConfirmDelete(true)}>
                    Delete workspace
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title="Delete workspace?"
        description="This permanently deletes your workspace and all associated data. This cannot be undone."
        confirmLabel="Delete forever"
        typedConfirmation={company.name}
        onConfirm={() => toast.success("Workspace deletion scheduled")}
      />
    </div>
  );
}
