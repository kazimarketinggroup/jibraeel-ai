import { create } from "zustand";
import { persist } from "zustand/middleware";
import { BUILT_IN_STATUSES, type StatusOption } from "@/lib/types";

interface StatusState {
  /** Workspace-defined statuses, on top of the built-ins. */
  custom: StatusOption[];
  addStatus: (s: Omit<StatusOption, "id" | "builtIn">) => StatusOption;
  removeStatus: (id: string) => void;
  renameStatus: (id: string, label: string) => void;
}

export const useStatusStore = create<StatusState>()(
  persist(
    (set, get) => ({
      custom: [],
      addStatus: (s) => {
        const status: StatusOption = {
          ...s,
          id: `st_${Math.random().toString(36).slice(2, 9)}`,
        };
        set({ custom: [...get().custom, status] });
        return status;
      },
      removeStatus: (id) => set({ custom: get().custom.filter((s) => s.id !== id) }),
      renameStatus: (id, label) =>
        set({
          custom: get().custom.map((s) => (s.id === id ? { ...s, label } : s)),
        }),
    }),
    { name: "dealflow-statuses" }
  )
);

/** All selectable statuses: built-ins first, then custom. */
export function useAllStatuses(): StatusOption[] {
  const custom = useStatusStore((s) => s.custom);
  return [...BUILT_IN_STATUSES, ...custom];
}

/** Resolve a status id to its display option, with a safe fallback. */
export function resolveStatus(
  id: string,
  all: StatusOption[]
): StatusOption {
  return (
    all.find((s) => s.id === id) ?? {
      id,
      label: id,
      cls: "bg-muted text-muted-foreground",
      dot: "bg-muted-foreground",
    }
  );
}
