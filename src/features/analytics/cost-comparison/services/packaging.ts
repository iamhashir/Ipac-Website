import { supabase } from "@/lib/supabase";
import type {
	ComparisonBox,
	ComparisonSpecifications,
	ComparisonPackage,
	PackageSpecifications,
} from "../types";

const pageSize = 1000;

async function fetchPages<T>(
	fetchPage: (
		from: number,
		to: number,
	) => PromiseLike<{ data: T[] | null; error: unknown }>,
): Promise<T[]> {
	const rows: T[] = [];
	for (let offset = 0; ; offset += pageSize) {
		const { data, error } = await fetchPage(offset, offset + pageSize - 1);
		if (error) throw error;
		rows.push(...(data ?? []));
		if (!data || data.length < pageSize) return rows;
	}
}

export function fetchComparisonPackages(orderId: string, signal: AbortSignal) {
	return fetchPages<ComparisonPackage>((from, to) =>
		supabase
			.from("order_packages")
			.select("id,package_number,description")
			.eq("order_id", orderId)
			.order("package_number")
			.order("id")
			.range(from, to)
			.abortSignal(signal),
	);
}

export function fetchComparisonBoxes(packageId: string, signal: AbortSignal) {
	return fetchPages<ComparisonBox>((from, to) =>
		supabase
			.from("order_pkg_instance")
			.select("id,instance_number,ipac_reference")
			.eq("order_package_id", packageId)
			.order("instance_number")
			.order("id")
			.range(from, to)
			.abortSignal(signal),
	);
}

function unwrapSpecifications(
	value: PackageSpecifications | PackageSpecifications[] | null,
): PackageSpecifications | null {
	return Array.isArray(value) ? (value[0] ?? null) : value;
}

/** Specifications belong to the box's package, not to the physical instance. */
export async function fetchComparisonSpecifications(
	orderId: string,
	packageId: string,
	signal: AbortSignal,
): Promise<ComparisonSpecifications> {
	const { data, error } = await supabase
		.from("order_packages")
		.select(
			"original:package_info!order_packages_original_pkg_info_fkey(internal_length,internal_width,internal_height,external_length,external_width,external_height,net_weight,tare,gross_weight),final:package_info!order_packages_final_pkg_info_fkey(internal_length,internal_width,internal_height,external_length,external_width,external_height,net_weight,tare,gross_weight)",
		)
		.eq("order_id", orderId)
		.eq("id", packageId)
		.abortSignal(signal)
		.maybeSingle();
	if (error) throw error;
	if (!data) throw new Error("Package is no longer available.");
	return {
		original: unwrapSpecifications(data.original),
		final: unwrapSpecifications(data.final),
	};
}
