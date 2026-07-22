import type { Client, TeamMember } from "./types";

/**
 * Synchronous name lookups used across the UI (avatars, "assigned by X",
 * client chips). React Query owns the real data; these caches are refreshed
 * from the team and client hooks so components can resolve a name without
 * awaiting anything.
 */

let teamCache: TeamMember[] = [];
let clientCache: Client[] = [];

export function primeTeamCache(members: TeamMember[]) {
  teamCache = members;
}

export function primeClientCache(clients: Client[]) {
  clientCache = clients;
}

export function memberById(id: string): TeamMember | undefined {
  return teamCache.find((m) => m.id === id);
}

export function memberName(id: string): string {
  return memberById(id)?.name ?? "Unassigned";
}

export function allMembers(): TeamMember[] {
  return teamCache;
}

export function clientById(id: string): Client | undefined {
  return clientCache.find((c) => c.id === id);
}

/** Company name is what people recognise, so lead with it. */
export function clientLabel(id?: string): string | undefined {
  if (!id) return undefined;
  return clientById(id)?.companyName;
}
