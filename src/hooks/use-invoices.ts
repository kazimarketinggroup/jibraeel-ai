"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Invoice, InvoiceStatus } from "@/lib/types";
import {
  createInvoice,
  deleteInvoice,
  getInvoice,
  getInvoices,
  sendInvoice,
  setInvoiceStatus,
  updateInvoice,
  type CreateInvoiceInput,
  type SendInvoiceInput,
} from "@/services/invoices";

const KEY = ["invoices"];

export function useInvoices() {
  return useQuery({ queryKey: KEY, queryFn: getInvoices });
}

export function useInvoice(id: string) {
  return useQuery({ queryKey: [...KEY, id], queryFn: () => getInvoice(id), enabled: !!id });
}

export function useCreateInvoice() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateInvoiceInput) => createInvoice(input),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useUpdateInvoice() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Partial<Invoice> }) =>
      updateInvoice(id, patch),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useSetInvoiceStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: InvoiceStatus }) =>
      setInvoiceStatus(id, status),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useSendInvoice() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: SendInvoiceInput) => sendInvoice(input),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useDeleteInvoice() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteInvoice(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}
