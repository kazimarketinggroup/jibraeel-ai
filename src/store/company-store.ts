"use client";

import { useOrganization } from "@/hooks/use-organization";

/**
 * Company details for display (invoice header, settings, onboarding).
 * Backed by the `organizations` row for the signed-in user — the shape is
 * kept stable so the components reading it did not need to change.
 */
export function useCompanyStore() {
  const { data: org } = useOrganization();

  return {
    name: org?.name ?? "Your company",
    logoDataUrl: org?.logo_url ?? null,
    industry: org?.industry ?? "",
    size: org?.size ?? "",
    address: org?.address ?? "",
    defaultTaxRate: Number(org?.default_tax_rate ?? 8),
  };
}
