import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { canAccessPage } from "@/lib/access";
import type { ComparisonLevel } from "../types";
import {
	fetchComparisonSpecifications,
	fetchComparisonPackages,
} from "../services/packaging";

export function useComparisonScope(orderId: string | undefined) {
	const [level, setLevel] = useState<ComparisonLevel>("package");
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
		enabled: enabled && level === "package",
		staleTime,
	});
	const packageId =
		packages.data?.find((pkg) => pkg.id === requestedPackageId)?.id ?? "";
	const specifications = useQuery({
		queryKey: [...queryKey, "specifications", packageId],
		queryFn: ({ signal }) =>
			fetchComparisonSpecifications(orderId ?? "", packageId, signal),
		enabled: enabled && level === "package" && !!packageId,
		staleTime,
	});

	return {
		level,
		setLevel,
		packageId,
		packages,
		specifications,
		selectPackage: setPackageId,
	};
}
