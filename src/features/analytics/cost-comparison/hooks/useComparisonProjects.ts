import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { canAccessPage } from "@/lib/access";
import { fetchComparisonProjects } from "../services/projects";

export function useComparisonProjects() {
	const { user, profile, loading } = useAuth();
	const role = profile?.roles?.name;
	return useQuery({
		queryKey: ["analytics", "comparison-projects", user?.id, role],
		queryFn: ({ signal }) => fetchComparisonProjects(signal),
		enabled: !loading && !!user && canAccessPage(role, "/analytics"),
		staleTime: 30_000,
	});
}
