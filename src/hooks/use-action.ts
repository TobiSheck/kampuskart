import { useMutation, useQueryClient, type QueryKey } from "@tanstack/react-query";
import { toast } from "sonner";

// Server validation errors arrive as a JSON list of issues; show the first one in plain words.
export function errorText(error: unknown): string {
  const message = error instanceof Error ? error.message : "";
  if (message.startsWith("[")) {
    try {
      const issues = JSON.parse(message) as { message?: string }[];
      const first = issues[0]?.message;
      if (first) return first;
    } catch {
      // not JSON after all
    }
  }
  return message || "Something went wrong. Please try again.";
}

// Wraps a server function (from useServerFn) as a mutation with toasts and cache refresh.
export function useAction<TInput, TResult>(
  fn: (options: { data: TInput }) => Promise<TResult>,
  options: { success?: string; keys?: QueryKey[]; onDone?: (result: TResult) => void } = {},
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: TInput) => fn({ data }),
    onSuccess: (result) => {
      if (options.success) toast.success(options.success);
      for (const queryKey of options.keys ?? []) void queryClient.invalidateQueries({ queryKey });
      options.onDone?.(result);
    },
    onError: (error) => toast.error(errorText(error)),
  });
}
