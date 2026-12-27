import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { lovable } from "@/integrations/lovable-client";
import { getPlanningData } from "@/lib/planning.functions";

export function usePlanning() {
  const fn = useServerFn(getPlanningData);
  const { data: session } = lovable.auth.useSession();
  return useQuery({
    queryKey: ["planning", session?.user.id],
    queryFn: () => fn(),
    enabled: !!session,
    retry: false,
  });
}
