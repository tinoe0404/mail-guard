"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  confirmAlert,
  createUser,
  getAlert,
  getMe,
  ingestEmail,
  listAlerts,
  listAudit,
  listModels,
  listRoles,
  listUsers,
  login,
  logout,
  releaseAlert,
  updateRoles,
  updateUser,
  verifyAudit,
  type Band,
  type Me,
  type StaffRole,
  type Status,
  type ThreatType,
  type UserCreate,
  type UserPatch,
} from "./generated";
import { ApiFailure, unwrap } from "./unwrap";

export type AlertFilters = {
  band?: Band;
  threat_type?: ThreatType;
  status?: Status;
  page: number;
};

export const PAGE_SIZE = 25;

/** The signed-in user, or null when there is no valid session (never throws on 401). */
export function useMe() {
  return useQuery<Me | null>({
    queryKey: ["me"],
    queryFn: async () => {
      try {
        return await unwrap<Me>(getMe());
      } catch (error) {
        if (error instanceof ApiFailure && error.status === 401) return null;
        throw error;
      }
    },
    retry: false,
    staleTime: 60_000,
  });
}

export function useLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: { username: string; password: string }) =>
      unwrap<Me>(login({ body })),
    onSuccess: (me) => queryClient.setQueryData(["me"], me),
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => unwrap(logout()),
    onSettled: () => {
      queryClient.clear();
      queryClient.setQueryData(["me"], null);
    },
  });
}

export function useAlerts(filters: AlertFilters) {
  return useQuery({
    queryKey: ["alerts", filters],
    queryFn: () =>
      unwrap(
        listAlerts({
          query: {
            band: filters.band,
            threat_type: filters.threat_type,
            status: filters.status,
            page: filters.page,
            page_size: PAGE_SIZE,
          },
        }),
      ),
    placeholderData: keepPreviousData,
  });
}

export function useAlert(id: number) {
  return useQuery({
    queryKey: ["alert", id],
    queryFn: () => unwrap(getAlert({ path: { id } })),
    retry: false,
  });
}

export function useDecision(id: number, kind: "release" | "confirm") {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (note: string) =>
      unwrap(
        kind === "release"
          ? releaseAlert({ path: { id }, body: { note } })
          : confirmAlert({ path: { id }, body: { note } }),
      ),
    onSuccess: (alert) => {
      queryClient.setQueryData(["alert", id], alert);
      void queryClient.invalidateQueries({ queryKey: ["alerts"] });
    },
    onError: (error) => {
      // Someone else decided first: reload so the screen shows what really happened.
      if (error instanceof ApiFailure && error.status === 409) {
        void queryClient.invalidateQueries({ queryKey: ["alert", id] });
        void queryClient.invalidateQueries({ queryKey: ["alerts"] });
      }
    },
  });
}

export type AuditFilters = { user?: string; action?: string; page: number };

export function useAudit(filters: AuditFilters) {
  return useQuery({
    queryKey: ["audit", filters],
    queryFn: () =>
      unwrap(
        listAudit({
          query: {
            user: filters.user || undefined,
            action: filters.action || undefined,
            page: filters.page,
            page_size: PAGE_SIZE,
          },
        }),
      ),
    placeholderData: keepPreviousData,
  });
}

export function useVerifyAudit() {
  return useMutation({ mutationFn: () => unwrap(verifyAudit()) });
}

export function useUsers() {
  return useQuery({ queryKey: ["users"], queryFn: () => unwrap(listUsers()) });
}

export function useCreateUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: UserCreate) => unwrap(createUser({ body })),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["users"] }),
  });
}

export function usePatchUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (args: { id: number; patch: UserPatch }) =>
      unwrap(updateUser({ path: { id: args.id }, body: args.patch })),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["users"] }),
  });
}

export function useRoles() {
  return useQuery({ queryKey: ["roles"], queryFn: () => unwrap(listRoles()) });
}

export function useUpdateRoles() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (roles: StaffRole[]) => unwrap(updateRoles({ body: roles })),
    onSuccess: (roles) => queryClient.setQueryData(["roles"], roles),
  });
}

export function useModels() {
  return useQuery({ queryKey: ["models"], queryFn: () => unwrap(listModels()) });
}

export function useIngest() {
  return useMutation({
    mutationFn: (file: File) => unwrap(ingestEmail({ body: { file } })),
  });
}
