import { describe, expect, it, vi } from "vitest";
import { fetchComparisonBoxes, fetchComparisonSpecifications } from "./packaging";

const query = vi.hoisted(() => ({
	from: vi.fn(),
	select: vi.fn(),
	eq: vi.fn(),
	order: vi.fn(),
	range: vi.fn(),
	abortSignal: vi.fn(),
	maybeSingle: vi.fn(),
}));

vi.mock("@/lib/supabase", () => ({ supabase: query }));

describe("package specification lookups", () => {
	it("loads physical instances only for the selected package", async () => {
		const rows = [{ id: "box-1", instance_number: 1, ipac_reference: "IPAC-BOX01" }];
		query.from.mockReturnValue(query);
		query.select.mockReturnValue(query);
		query.eq.mockReturnValue(query);
		query.order.mockReturnValue(query);
		query.range.mockReturnValue(query);
		query.abortSignal.mockResolvedValue({ data: rows, error: null });
		const signal = new AbortController().signal;
		expect(await fetchComparisonBoxes("pkg-1", signal)).toEqual(rows);
		expect(query.from).toHaveBeenCalledWith("order_pkg_instance");
		expect(query.eq).toHaveBeenCalledWith("order_package_id", "pkg-1");
		expect(query.order).toHaveBeenCalledWith("instance_number");
		expect(query.range).toHaveBeenCalledWith(0, 999);
		expect(query.abortSignal).toHaveBeenCalledWith(signal);
	});
	it("normalizes both stored versions and preserves zero and missing values", async () => {
		const original = {
			quantity: 7,
			internal_length: 160, internal_width: 90, internal_height: 110,
			external_length: 166, external_width: 96, external_height: 116,
			net_weight: 250, tare: 50, gross_weight: 300,
			box_type_id: "plywood", packing_type_id: "wood",
			sei_category: 6, sei_protection: 0,
			box_type_details: { name: "Box Plywood" },
			packing_type_details: [{ name: "Contact Wood" }],
			sei_category_details: { name: "SEI.4" },
			sei_protection_details: { name: "no sei protection", code: "no" },
		};
		const final = {
			...original,
			quantity: 0,
			box_type_id: "crated",
			box_type_details: null,
			sei_protection: null,
			sei_protection_details: null,
		};
		query.from.mockReturnValue(query);
		query.select.mockReturnValue(query);
		query.eq.mockReturnValue(query);
		query.abortSignal.mockReturnValue(query);
		query.maybeSingle.mockResolvedValue({ data: { original: [original], final }, error: null });

		const signal = new AbortController().signal;
		const result = await fetchComparisonSpecifications("order", "pkg", signal);
		expect(query.from).toHaveBeenCalledWith("order_packages");
		expect(query.eq).toHaveBeenCalledWith("order_id", "order");
		expect(query.eq).toHaveBeenCalledWith("id", "pkg");
		expect(query.abortSignal).toHaveBeenCalledWith(signal);
		expect(query.select).toHaveBeenCalledWith(expect.stringContaining("sei_protection_details:sei_protection!package_info_sei_protection_fkey(name,code)"));
		expect(result.original).toMatchObject({
			quantity: 7,
			box_type: { id: "plywood", label: "Box Plywood" },
			packing_type: { id: "wood", label: "Contact Wood" },
			sei_category: { id: 6, label: "SEI.4" },
			sei_protection: { id: 0, label: "no · no sei protection" },
		});
		expect(result.final).toMatchObject({
			quantity: 0,
			box_type: { id: "crated", label: null },
			sei_protection: null,
		});

		query.maybeSingle.mockResolvedValue({ data: { original, final: null }, error: null });
		expect((await fetchComparisonSpecifications("order", "pkg", signal)).final).toBeNull();
	});
});
