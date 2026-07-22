"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { useSession } from "@/components/auth/session-provider";

export type AvatarSource = "none" | "upload" | "google" | "github" | "linkedin" | "apple";

interface ProfileState {
  /** Uploaded image as a data URL. */
  uploadedAvatar: string | null;
  /** Avatar URLs supplied by connected OAuth providers. */
  providerAvatars: Partial<Record<Exclude<AvatarSource, "none" | "upload">, string>>;
  /** Which source the user has chosen to display. Optional — "none" shows initials. */
  avatarSource: AvatarSource;

  setUploadedAvatar: (dataUrl: string | null) => void;
  setProviderAvatar: (
    provider: Exclude<AvatarSource, "none" | "upload">,
    url: string | undefined
  ) => void;
  setAvatarSource: (source: AvatarSource) => void;
}

export const useProfileStore = create<ProfileState>()(
  persist(
    (set, get) => ({
      uploadedAvatar: null,
      providerAvatars: {},
      avatarSource: "none",

      setUploadedAvatar: (dataUrl) =>
        set({
          uploadedAvatar: dataUrl,
          // Selecting a new upload makes it the active avatar; clearing it
          // falls back to initials.
          avatarSource: dataUrl ? "upload" : "none",
        }),

      setProviderAvatar: (provider, url) =>
        set({
          providerAvatars: { ...get().providerAvatars, [provider]: url },
        }),

      setAvatarSource: (source) => set({ avatarSource: source }),
    }),
    { name: "dealflow-profile" }
  )
);

/**
 * The avatar to display, or null to fall back to initials.
 *
 * When the user hasn't chosen anything, we use the picture their identity
 * provider gave us (Google, GitHub) — that's stored on their profile at
 * signup, so social accounts have a photo without any setup.
 */
export function useResolvedAvatar(): string | null {
  const { uploadedAvatar, providerAvatars, avatarSource } = useProfileStore();
  const { profile } = useSession();

  if (avatarSource === "none") return profile?.avatar_url ?? null;
  if (avatarSource === "upload") return uploadedAvatar ?? profile?.avatar_url ?? null;
  return providerAvatars[avatarSource] ?? profile?.avatar_url ?? null;
}
