"use client";

import { useRef, useState } from "react";
import { Check, Trash2, Upload, UserCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { initials, cn } from "@/lib/utils";
import { useRole } from "@/hooks/use-role";
import { useUploadAvatar } from "@/hooks/use-profile";
import {
  useProfileStore,
  useResolvedAvatar,
  type AvatarSource,
} from "@/store/profile-store";

const PROVIDERS: {
  id: Exclude<AvatarSource, "none" | "upload">;
  label: string;
  icon: React.ReactNode;
}[] = [
  { id: "google", label: "Google", icon: <GoogleIcon /> },
  { id: "github", label: "GitHub", icon: <GitHubIcon /> },
  { id: "linkedin", label: "LinkedIn", icon: <LinkedInIcon /> },
  { id: "apple", label: "Apple", icon: <AppleIcon /> },
];

const PLACEHOLDER_BG: Record<string, string> = {
  google: "#4285F4",
  github: "#24292F",
  linkedin: "#0A66C2",
  apple: "#111111",
};

/** Self-contained SVG data URL — no network needed. */
function placeholderAvatar(name: string, provider: string) {
  const bg = PLACEHOLDER_BG[provider] ?? "#333333";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128"><rect width="128" height="128" fill="${bg}"/><text x="50%" y="50%" dy=".36em" text-anchor="middle" font-family="system-ui,sans-serif" font-size="52" font-weight="600" fill="#ffffff">${initials(name)}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

/**
 * Profile picture: upload your own, or use the photo from a connected
 * account. Entirely optional — with no picture we show initials.
 */
export function ProfilePicture() {
  const { currentUser } = useRole();
  const fileRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const {
    uploadedAvatar,
    providerAvatars,
    avatarSource,
    setUploadedAvatar,
    setProviderAvatar,
    setAvatarSource,
  } = useProfileStore();
  const resolved = useResolvedAvatar();
  const uploadAvatar = useUploadAvatar();

  function readFile(file: File) {
    if (!file.type.startsWith("image/")) {
      toast.error("Please choose an image file");
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      toast.error("Image must be under 4MB");
      return;
    }
    // Show it immediately (local preview), then persist to storage + the
    // profile row so every teammate sees it too — not just this browser.
    const reader = new FileReader();
    reader.onload = () => setUploadedAvatar(reader.result as string);
    reader.readAsDataURL(file);

    uploadAvatar.mutate(file, {
      onSuccess: () => {
        setAvatarSource("upload");
        toast.success("Profile picture updated");
      },
      onError: (e) => toast.error(e instanceof Error ? e.message : "Upload failed"),
    });
  }

  /**
   * Auth wiring is out of scope. Connecting a provider stands in for the
   * OAuth flow: once real auth lands, store the `picture` / `avatar_url`
   * claim from the provider here instead of this generated placeholder.
   */
  function connectProvider(id: Exclude<AvatarSource, "none" | "upload">, label: string) {
    if (providerAvatars[id]) {
      setAvatarSource(id);
      toast.success(`Using your ${label} photo`);
      return;
    }
    setProviderAvatar(id, placeholderAvatar(currentUser.name, id));
    setAvatarSource(id);
    toast.success(`${label} connected — using that photo`);
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-5">
        {/* preview */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            const file = e.dataTransfer.files?.[0];
            if (file) readFile(file);
          }}
          className={cn(
            "relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 transition-colors",
            dragging ? "border-foreground bg-accent" : "border-border"
          )}
        >
          {resolved ? (
            <img src={resolved} alt="Profile" className="h-full w-full object-cover" />
          ) : (
            <span className="text-xl font-semibold text-muted-foreground">
              {initials(currentUser.name)}
            </span>
          )}
        </div>

        <div className="flex-1">
          <p className="text-sm font-medium">Profile picture</p>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Optional. Upload an image, or use the photo from a connected account.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={() => fileRef.current?.click()}>
              <Upload className="h-3.5 w-3.5" /> Upload
            </Button>
            {resolved && (
              <Button
                size="sm"
                variant="ghost"
                className="text-muted-foreground"
                onClick={() => {
                  setAvatarSource("none");
                  toast.success("Showing your initials instead");
                }}
              >
                <Trash2 className="h-3.5 w-3.5" /> Remove
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* source picker */}
      <div>
        <p className="mb-2 text-sm font-medium">Use photo from</p>
        <div className="grid gap-2 sm:grid-cols-2">
          <SourceOption
            active={avatarSource === "none"}
            onClick={() => setAvatarSource("none")}
            icon={<UserCircle className="h-4 w-4" />}
            label="Initials"
            hint="No picture"
          />
          <SourceOption
            active={avatarSource === "upload"}
            disabled={!uploadedAvatar}
            onClick={() => setAvatarSource("upload")}
            icon={<Upload className="h-4 w-4" />}
            label="Uploaded image"
            hint={uploadedAvatar ? "Your upload" : "Nothing uploaded yet"}
          />
          {PROVIDERS.map((p) => (
            <SourceOption
              key={p.id}
              active={avatarSource === p.id}
              onClick={() => connectProvider(p.id, p.label)}
              icon={p.icon}
              label={p.label}
              hint={providerAvatars[p.id] ? "Connected" : "Connect to use"}
            />
          ))}
        </div>
      </div>

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) readFile(file);
          e.target.value = "";
        }}
      />
    </div>
  );
}

function SourceOption({
  active,
  disabled,
  onClick,
  icon,
  label,
  hint,
}: {
  active: boolean;
  disabled?: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
  hint: string;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "flex items-center gap-3 rounded-xl border p-3 text-left transition-colors",
        active ? "border-foreground bg-accent/50" : "hover:bg-accent/30",
        disabled && "cursor-not-allowed opacity-50"
      )}
    >
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-secondary">
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium">{label}</span>
        <span className="block truncate text-xs text-muted-foreground">{hint}</span>
      </span>
      {active && <Check className="h-4 w-4 shrink-0" />}
    </button>
  );
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4">
      <path fill="currentColor" d="M12 11v2.8h4a3.4 3.4 0 0 1-1.5 2.2v1.8h2.4A7.3 7.3 0 0 0 19.5 12c0-.5 0-1-.1-1.4H12Z" />
      <path fill="currentColor" opacity="0.7" d="M12 20a7.4 7.4 0 0 0 5.1-1.9l-2.4-1.8a4.6 4.6 0 0 1-7-2.5H5.2v1.9A7.9 7.9 0 0 0 12 20Z" />
      <path fill="currentColor" opacity="0.5" d="M7.7 13.8a4.7 4.7 0 0 1 0-3l-2.5-1.9a7.9 7.9 0 0 0 0 6.8l2.5-1.9Z" />
      <path fill="currentColor" opacity="0.85" d="M12 7.5a4.3 4.3 0 0 1 3 1.2l2.2-2.2A7.6 7.6 0 0 0 12 4a7.9 7.9 0 0 0-6.8 3.9l2.5 1.9A4.7 4.7 0 0 1 12 7.5Z" />
    </svg>
  );
}
function GitHubIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor">
      <path d="M12 2a10 10 0 0 0-3.2 19.5c.5.1.7-.2.7-.5v-1.7c-2.8.6-3.4-1.3-3.4-1.3-.4-1.2-1.1-1.5-1.1-1.5-.9-.6.1-.6.1-.6 1 .1 1.5 1 1.5 1 .9 1.6 2.4 1.1 3 .9.1-.7.3-1.1.6-1.4-2.2-.2-4.6-1.1-4.6-5 0-1.1.4-2 1-2.6-.1-.3-.4-1.3.1-2.7 0 0 .8-.3 2.7 1a9.4 9.4 0 0 1 5 0c1.9-1.3 2.7-1 2.7-1 .5 1.4.2 2.4.1 2.7.6.6 1 1.5 1 2.6 0 3.9-2.4 4.7-4.6 5 .3.3.6.9.6 1.9v2.8c0 .3.2.6.7.5A10 10 0 0 0 12 2Z" />
    </svg>
  );
}
function LinkedInIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor">
      <path d="M6.94 5a1.94 1.94 0 1 1-3.88 0 1.94 1.94 0 0 1 3.88 0ZM3.3 8.4h3.3V21H3.3V8.4Zm5.6 0h3.16v1.72h.05c.44-.83 1.5-1.72 3.1-1.72 3.3 0 3.9 2.17 3.9 5V21h-3.3v-6.02c0-1.44-.03-3.29-2-3.29-2.01 0-2.32 1.57-2.32 3.19V21H8.9V8.4Z" />
    </svg>
  );
}
function AppleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor">
      <path d="M16.4 12.8c0-2.2 1.8-3.3 1.9-3.4-1-1.5-2.6-1.7-3.2-1.7-1.4-.1-2.6.8-3.3.8-.7 0-1.7-.8-2.8-.8-1.4 0-2.8.8-3.5 2.1-1.5 2.6-.4 6.5 1.1 8.6.7 1 1.5 2.2 2.6 2.1 1-.04 1.4-.7 2.7-.7 1.2 0 1.6.7 2.7.6 1.1 0 1.8-1 2.5-2 .8-1.2 1.1-2.3 1.1-2.4-.02-.02-2.1-.8-2.1-3.1ZM14.3 6.2c.6-.7 1-1.7.9-2.7-.8 0-1.9.6-2.5 1.3-.5.6-1 1.6-.9 2.6.9.1 1.9-.5 2.5-1.2Z" />
    </svg>
  );
}
