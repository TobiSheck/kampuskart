import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";

import { lovable } from "@/integrations/lovable-client";
import { getMe } from "@/lib/account.functions";

export function useMe() {
  const { data: session, isPending } = lovable.auth.useSession();
  const fetchMe = useServerFn(getMe);
  const query = useQuery({
    queryKey: ["me", session?.user.id ?? null],
    queryFn: () => fetchMe(),
    enabled: !!session,
    staleTime: 30_000,
  });
  return {
    session: session ?? null,
    sessionPending: isPending,
    me: session ? (query.data ?? null) : null,
    meLoading: !!session && query.isPending,
    meError: !!session && query.isError,
  };
}
