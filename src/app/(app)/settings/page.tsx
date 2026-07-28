"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Building2,
  CreditCard,
  KeyRound,
  ShieldAlert,
  Sparkles,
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
import { Skeleton } from "@/components/ui/skeleton";
import { ProgressBar } from "@/components/shared/progress-bar";
import { LogoDropzone } from "@/components/shared/logo-dropzone";
import { ProfilePicture } from "@/components/settings/profile-picture";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { RoleLockedBanner } from "@/components/shared/role-locked-banner";
import { ProviderButtons, hasProviders } from "@/components/auth/provider-buttons";
import { useCompanyStore } from "@/store/company-store";
import { useSubscription, useUpdateOrganization, useUploadLogo } from "@/hooks/use-organization";
import { usePendingInvites, useTeam } from "@/hooks/use-team";
import { useRole } from "@/hooks/use-role";
import { useSession } from "@/components/auth/session-provider";
import { useDeleteOrganization, useUpdateProfile } from "@/hooks/use-profile";
import type { Role } from "@/lib/types";
import { cn, formatCurrency } from "@/lib/utils";
import { dateLabel } from "@/lib/format";

type TabId = "profile" | "company" | "auth" | "billing" | "danger";
const TABS: { id: TabId; label: string; icon: typeof UserCircle; roles: Role[] }[] = [
  { id: "profile", label: "Profile", icon: UserCircle, roles: ["admin", "employee"] },
  { id: "company", label: "Company", icon: Building2, roles: ["admin"] },
  { id: "auth", label: "Authentication", icon: KeyRound, roles: ["admin", "employee"] },
  { id: "billing", label: "Billing", icon: CreditCard, roles: ["admin"] },
  { id: "danger", label: "Danger Zone", icon: ShieldAlert, roles: ["admin"] },
];

export default function SettingsPage() {
  return <SettingsView />;
}

export function SettingsView({ initialTab }: { initialTab?: TabId } = {}) {
  const router = useRouter();
  const { role, isAdmin, isOwner, currentUser } = useRole();
  const { profile, signOut } = useSession();
  const company = useCompanyStore();
  const updateOrg = useUpdateOrganization();
  const uploadLogo = useUploadLogo();
  const updateProfile = useUpdateProfile();
  const deleteOrg = useDeleteOrganization();
  const { data: subscription, isLoading: subLoading } = useSubscription();
  const { data: team } = useTeam();
  const { data: pendingInvites } = usePendingInvites();

  // Seats in use = active members plus invitations not yet accepted, exactly
  // how the database counts them when enforcing the limit. Leaving pending
  // invites out would show a number that disagrees with the block you hit.
  const activeMembers = (team ?? []).filter((m) => m.status !== "suspended").length;
  const pendingCount = (pendingInvites ?? []).length;
  const seatsUsed = activeMembers + pendingCount;
  const seatLimit = subscription?.plans?.seat_limit ?? null;

  // Edited locally, saved on "Save changes".
  const [companyName, setCompanyName] = useState(company.name);
  useEffect(() => setCompanyName(company.name), [company.name]);

  const [profileName, setProfileName] = useState("");
  const [profileTitle, setProfileTitle] = useState("");
  useEffect(() => {
    setProfileName(profile?.name ?? "");
    setProfileTitle(profile?.title ?? "");
  }, [profile?.name, profile?.title]);
  const visibleTabs = TABS.filter((t) => t.roles.includes(role));
  const [tab, setTab] = useState<TabId>(initialTab ?? "profile");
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
                    <Input
                      id="pname"
                      value={profileName}
                      onChange={(e) => setProfileName(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="pemail">Email</Label>
                    <Input id="pemail" type="email" value={currentUser.email} disabled />
                    <p className="text-xs text-muted-foreground">
                      Changing your email needs a confirmation link, which isn&apos;t
                      available until email sending is set up.
                    </p>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="ptitle">Job title</Label>
                  <Input
                    id="ptitle"
                    value={profileTitle}
                    onChange={(e) => setProfileTitle(e.target.value)}
                    placeholder="Account Executive"
                  />
                </div>
                <div className="flex justify-end">
                  <Button
                    disabled={updateProfile.isPending || !profileName.trim()}
                    onClick={() =>
                      updateProfile.mutate(
                        { name: profileName.trim(), title: profileTitle.trim() },
                        {
                          onSuccess: () => toast.success("Profile saved"),
                          onError: (err) =>
                            toast.error(
                              err instanceof Error ? err.message : "Could not save your profile"
                            ),
                        }
                      )
                    }
                  >
                    Save changes
                  </Button>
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
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium">Change password</p>
                    <Badge variant="muted" className="gap-1">
                      <Sparkles className="h-3 w-3" />
                      Coming soon
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Password changes need a confirmation email, which is switched on once
                    email delivery is configured for the workspace.
                  </p>
                  <Input type="password" placeholder="Current password" disabled />
                  <Input type="password" placeholder="New password" disabled />
                  <div className="flex justify-end">
                    <Button variant="outline" disabled>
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
                  {subscription && (
                    <Badge
                      variant={
                        subscription.status === "active"
                          ? "success"
                          : subscription.status === "trialing"
                          ? "info"
                          : "warning"
                      }
                    >
                      {subscription.plans?.name ?? subscription.plan_id}
                      {subscription.status === "trialing" && " · Trial"}
                    </Badge>
                  )}
                </CardHeader>
                <CardContent className="space-y-5">
                  {subLoading ? (
                    <Skeleton className="h-28" />
                  ) : !subscription ? (
                    <p className="text-sm text-muted-foreground">
                      No subscription found for this workspace.
                    </p>
                  ) : (
                    <>
                      <div className="flex items-end gap-1">
                        <span className="font-display text-3xl font-bold tabular-nums">
                          {formatCurrency(
                            Number(
                              subscription.billing_interval === "yearly"
                                ? subscription.plans?.price_yearly ?? 0
                                : subscription.plans?.price_monthly ?? 0
                            )
                          )}
                        </span>
                        <span className="mb-1 text-sm text-muted-foreground">
                          /seat/mo · billed {subscription.billing_interval}
                        </span>
                      </div>

                      {subscription.status === "trialing" && subscription.trial_ends_at && (
                        <p className="rounded-xl border bg-secondary/40 p-3 text-sm text-muted-foreground">
                          Your trial runs until {dateLabel(subscription.trial_ends_at)}.
                        </p>
                      )}

                      <div>
                        <div className="mb-1.5 flex justify-between text-sm">
                          <span className="text-muted-foreground">Seats used</span>
                          <span className="font-medium tabular-nums">
                            {seatsUsed}
                            {seatLimit ? ` / ${seatLimit}` : " / unlimited"}
                            {pendingCount > 0 && (
                              <span className="ml-1 font-normal text-muted-foreground">
                                ({activeMembers} active + {pendingCount} pending)
                              </span>
                            )}
                          </span>
                        </div>
                        <ProgressBar
                          value={seatLimit ? Math.min(100, (seatsUsed / seatLimit) * 100) : 0}
                        />
                      </div>

                      <p className="text-xs text-muted-foreground">
                        Need a different plan or more seats? Contact us at{" "}
                        <a
                          href="mailto:hello@kazimarketinggroup.co.uk"
                          className="text-foreground underline underline-offset-2"
                        >
                          hello@kazimarketinggroup.co.uk
                        </a>
                        . Self-serve billing is coming soon.
                      </p>
                    </>
                  )}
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
                <div className="flex items-center justify-between gap-4 rounded-xl border border-danger/20 p-4">
                  <div>
                    <p className="text-sm font-medium">Delete workspace</p>
                    <p className="text-xs text-muted-foreground">
                      Permanently deletes {company.name} — every client, deal, invoice,
                      task and project, for everyone on the team.
                      {!isOwner && " Only the workspace owner can do this."}
                    </p>
                  </div>
                  <Button
                    variant="destructive"
                    disabled={!isOwner || deleteOrg.isPending}
                    onClick={() => setConfirmDelete(true)}
                  >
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
        onConfirm={() =>
          deleteOrg.mutate(undefined, {
            onSuccess: async () => {
              toast.success("Workspace deleted");
              // Their profile went with the organization, so there's nothing
              // left to sign in to.
              await signOut();
              router.replace("/");
            },
            onError: (err) =>
              toast.error(
                err instanceof Error ? err.message : "Could not delete the workspace"
              ),
          })
        }
      />
    </div>
  );
}
