import { trpc } from "@/lib/trpc";
import { useCallback } from "react";

/** Session state for the professional area. Nothing is kept in browser storage: the cookie is httpOnly. */
export function useAuth() {
  const utils = trpc.useUtils();
  const me = trpc.auth.me.useQuery(undefined, { retry: false, refetchOnWindowFocus: false });
  const logoutMutation = trpc.auth.logout.useMutation();

  const logout = useCallback(async () => {
    await logoutMutation.mutateAsync();
    utils.auth.me.setData(undefined, null);
    await utils.auth.me.invalidate();
  }, [logoutMutation, utils]);

  return {
    user: me.data ?? null,
    loading: me.isLoading || logoutMutation.isPending,
    isAuthenticated: Boolean(me.data),
    refresh: () => me.refetch(),
    logout,
  };
}
