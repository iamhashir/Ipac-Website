import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { canAccessPage } from "@/lib/access";
import {
	fetchComparisonSpecifications,
	fetchComparisonPackages,
} from "../services/packaging";

export function useComparisonScope(orderId: string | undefined) {
	const [requestedPackageId, setPackageId] = useState("");
	const { user, profile, loading } = useAuth();
	const role = profile?.roles?.name;
	const enabled =
		!loading && !!user && canAccessPage(role, "/analytics") && !!orderId;
	const queryKey = ["analytics", "comparison-scope", user?.id, role, orderId];
	const staleTime = 30_000;

	const packages = useQuery({
		queryKey: [...queryKey, "packages"],
		queryFn: ({ signal }) => fetchComparisonPackages(orderId ?? "", signal),
		enabled,
		staleTime,
	});
	const packageId =
		packages.data?.find((pkg) => pkg.id === requestedPackageId)?.id ?? "";
	const specifications = useQuery({
		queryKey: [...queryKey, "specifications", packageId],
		queryFn: ({ signal }) =>
			fetchComparisonSpecifications(orderId ?? "", packageId, signal),
		enabled: enabled && !!packageId,
		staleTime,
	});

	return {
		packageId,
		packages,
		specifications,
		selectPackage: setPackageId,
	};
}
