import { supabase } from "@/lib/supabase";
import type {
	ComparisonBox,
	ComparisonSpecifications,
	ComparisonPackage,
	PackageSpecifications,
	SpecificationChoice,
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

type Related<T> = T | T[] | null;
type Lookup = { name: string | null; code?: string | number | null };
type RawSpecifications = Omit<
	PackageSpecifications,
	"box_type" | "packing_type" | "sei_category" | "sei_protection"
> & {
	box_type_id: string | null;
	packing_type_id: string | null;
	sei_category: number | null;
	sei_protection: number | null;
	box_type_details: Related<Lookup>;
	packing_type_details: Related<Lookup>;
	sei_category_details: Related<Lookup>;
	sei_protection_details: Related<Lookup>;
};

function unwrap<T>(value: Related<T>): T | null {
	return Array.isArray(value) ? (value[0] ?? null) : value;
}

function choice(
	id: string | number | null,
	details: Related<Lookup>,
	includeCode = false,
): SpecificationChoice | null {
	if (id == null) return null;
	const lookup = unwrap(details);
	const name = lookup?.name;
	const code = includeCode ? lookup?.code : null;
	const label = code != null && name ? `${code} · ${name}` : name ?? (code != null ? String(code) : null);
	return { id, label };
}

function normalize(value: Related<RawSpecifications>): PackageSpecifications | null {
	const row = unwrap(value);
	if (!row) return null;
	const {
		box_type_id, packing_type_id, sei_category, sei_protection,
		box_type_details, packing_type_details, sei_category_details, sei_protection_details,
		...measurements
	} = row;
	return {
		...measurements,
		box_type: choice(box_type_id, box_type_details),
		packing_type: choice(packing_type_id, packing_type_details),
		sei_category: choice(sei_category, sei_category_details),
		sei_protection: choice(sei_protection, sei_protection_details, true),
	};
}

const specificationFields = "quantity,internal_length,internal_width,internal_height,external_length,external_width,external_height,net_weight,tare,gross_weight,box_type_id,packing_type_id,sei_category,sei_protection,box_type_details:box_type!package_info_box_type_id_fkey(name),packing_type_details:packing_types!package_info_packing_type_id_fkey(name),sei_category_details:sei_categories!package_info_sei_category_fkey(name),sei_protection_details:sei_protection!package_info_sei_protection_fkey(name,code)" as const;
const specificationSelection = `original:package_info!order_packages_original_pkg_info_fkey(${specificationFields}),final:package_info!order_packages_final_pkg_info_fkey(${specificationFields})` as const;

/** Compare the two stored package versions, independent of physical instances. */
export async function fetchComparisonSpecifications(
	orderId: string,
	packageId: string,
	signal: AbortSignal,
): Promise<ComparisonSpecifications> {
	const { data, error } = await supabase
		.from("order_packages")
		.select(specificationSelection)
		.eq("order_id", orderId)
		.eq("id", packageId)
		.abortSignal(signal)
		.maybeSingle();
	if (error) throw error;
	if (!data) throw new Error("Package is no longer available.");
	return {
		original: normalize(data.original),
		final: normalize(data.final),
	};
}
