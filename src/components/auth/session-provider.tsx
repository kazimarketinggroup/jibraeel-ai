"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase/client";
import type { DbOrganization, DbProfile } from "@/lib/supabase/types";

export interface SessionState {
  user: User | null;
  profile: DbProfile | null;
  organization: DbOrganization | null;
  isSuperAdmin: boolean;
  loading: boolean;
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
}

const SessionContext = createContext<SessionState | null>(null);

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<DbProfile | null>(null);
  const [organization, setOrganization] = useState<DbOrganization | null>(null);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  // Avoids refetching the profile when Supabase re-emits the same session
  // (token refresh, tab focus), which otherwise causes visible stalls.
  const loadedFor = useRef<string | null>(null);

  const load = useCallback(async (nextUser: User | null, force = false) => {
    setUser(nextUser);

    if (!nextUser) {
      loadedFor.current = null;
      setProfile(null);
      setOrganization(null);
      setIsSuperAdmin(false);
      setLoading(false);
      return;
    }

    if (!force && loadedFor.current === nextUser.id) {
      setLoading(false);
      return;
    }
    loadedFor.current = nextUser.id;

    // Profile and platform-admin lookups don't depend on each other, so run
    // them together rather than one after the other.
    const [{ data: prof }, { data: admin }] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", nextUser.id).maybeSingle(),
      supabase
        .from("platform_admins")
        .select("id")
        .eq("id", nextUser.id)
        .eq("is_active", true)
        .maybeSingle(),
    ]);

    setIsSuperAdmin(!!admin);
    setProfile(prof ?? null);
    // The app is usable as soon as we know who this is; the organization
    // record can arrive a moment later.
    setLoading(false);

    if (prof?.org_id) {
      const { data: org } = await supabase
        .from("organizations")
        .select("*")
        .eq("id", prof.org_id)
        .maybeSingle();
      setOrganization(org ?? null);
    } else {
      setOrganization(null);
    }
  }, []);

  useEffect(() => {
    let active = true;

    supabase.auth.getSession().then(({ data }) => {
      if (active) load(data.session?.user ?? null);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      // A token refresh carries the same user — no need to reload anything.
      if (event === "TOKEN_REFRESHED") return;
      load(session?.user ?? null);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [load]);

  const refresh = useCallback(async () => {
    const { data } = await supabase.auth.getSession();
    await load(data.session?.user ?? null, true);
  }, [load]);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    loadedFor.current = null;
    setUser(null);
    setProfile(null);
    setOrganization(null);
    setIsSuperAdmin(false);
    // The cached role cookies (df_platform / df_role) are httpOnly, so the
    // client can't delete them — only the server can. A hard navigation to
    // /login hits the middleware with no session, which clears them. Without
    // this, those cookies would linger until they expired. (They're already
    // user-bound so they can't escalate anyone, but leave nothing stale.)
    if (typeof window !== "undefined") {
      window.location.assign("/login");
    }
  }, []);

  const value = useMemo<SessionState>(
    () => ({ user, profile, organization, isSuperAdmin, loading, refresh, signOut }),
    [user, profile, organization, isSuperAdmin, loading, refresh, signOut]
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionState {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error("useSession must be used inside <SessionProvider>");
  return ctx;
}
