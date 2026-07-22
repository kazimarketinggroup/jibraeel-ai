"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Project, ProjectMember } from "@/lib/types";
import {
  addProjectMember,
  completeProject,
  createProject,
  getProject,
  getProjects,
  removeProjectMember,
  reopenProject,
  updateProject,
  type CreateProjectInput,
} from "@/services/projects";

const KEY = ["projects"];

export function useProjects() {
  return useQuery({ queryKey: KEY, queryFn: getProjects });
}

export function useProject(id: string) {
  return useQuery({ queryKey: [...KEY, id], queryFn: () => getProject(id), enabled: !!id });
}

export function useCreateProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateProjectInput) => createProject(input),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useUpdateProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Partial<Project> }) =>
      updateProject(id, patch),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useAddProjectMember() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, member }: { id: string; member: ProjectMember }) =>
      addProjectMember(id, member),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useRemoveProjectMember() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, memberId }: { id: string; memberId: string }) =>
      removeProjectMember(id, memberId),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useCompleteProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => completeProject(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useReopenProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => reopenProject(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}
