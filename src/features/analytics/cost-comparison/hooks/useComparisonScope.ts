import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { canAccessPage } from "@/lib/access";
import {
	fetchComparisonBoxes,
	fetchComparisonSpecifications,
	fetchComparisonPackages,
} from "../services/packaging";

export function useComparisonScope(orderId: string | undefined) {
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
		enabled: enabled && !!packageId,
		staleTime,
	});
	const boxId = boxes.data?.find((box) => box.id === requestedBoxId)?.id ?? "";
	const specifications = useQuery({
		// Sibling boxes share these records; do not fetch the same data per box.
		queryKey: [...queryKey, "specifications", packageId],
		queryFn: ({ signal }) =>
			fetchComparisonSpecifications(orderId ?? "", packageId, signal),
		enabled: enabled && !!boxId,
		staleTime,
	});

	return {
		packageId,
		boxId,
		packages,
		boxes,
		specifications,
		selectPackage: (id: string) => {
			setPackageId(id);
			setBoxId("");
		},
		selectBox: setBoxId,
	};
}
