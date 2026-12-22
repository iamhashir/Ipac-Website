import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { canAccessPage } from "@/lib/access";
import type { ComparisonLevel } from "../types";
import {
	fetchComparisonBoxes,
	fetchComparisonSpecifications,
	fetchComparisonPackages,
} from "../services/packaging";

export function useComparisonScope(orderId: string | undefined) {
	const [level, setLevel] = useState<ComparisonLevel>("package");
	const [requestedPackageId, setPackageId] = useState("");
	const [requestedBoxId, setBoxId] = useState("");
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
	const boxes = useQuery({
		queryKey: [...queryKey, "boxes", packageId],
		queryFn: ({ signal }) => fetchComparisonBoxes(packageId, signal),
		enabled: enabled && level === "box" && !!packageId,
		staleTime,
	});
	const boxId = boxes.data?.find((box) => box.id === requestedBoxId)?.id ?? "";
	const hasNoBoxes = boxes.isSuccess && boxes.data.length === 0;
	// Both scopes use the same original/final package templates.
	const specifications = useQuery({
		queryKey: [...queryKey, "specifications", packageId],
		queryFn: ({ signal }) =>
			fetchComparisonSpecifications(orderId ?? "", packageId, signal),
		enabled: enabled && !!packageId,
		staleTime,
	});

	return {
		level,
		setLevel,
		packageId,
		packages,
		boxId,
		boxes,
		hasNoBoxes,
		specifications,
		selectPackage: (id: string) => {
			setPackageId(id);
			setBoxId("");
		},
		selectBox: setBoxId,
	};
}
