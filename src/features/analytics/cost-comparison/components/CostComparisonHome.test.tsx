// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchComparisonBoxes, fetchComparisonSpecifications, fetchComparisonPackages } from "../services/packaging";
import { BOX_STAGE_PREFERENCE_KEY, STAGE_PREFERENCE_KEY } from "../config/comparisonStages";
import { CostComparisonHome } from "./CostComparisonHome";

vi.mock("@tanstack/react-router", () => ({
	Link: ({ to, children }: { to: string; children: ReactNode }) => <a href={to}>{children}</a>,
}));

vi.mock("../hooks/useComparisonProjects", () => ({
	useComparisonProjects: () => ({
		data: [
			{ id: "1", name: "Project Alpha", reference: "IPAC-001", clientId: "a", clientName: "Client A", status: "completed" },
			{ id: "2", name: "Project Beta", reference: "IPAC-002", clientId: "b", clientName: "Client B", status: "in_progress" },
			...Array.from({ length: 12 }, (_, index) => ({ id: `batch-${index + 1}`, name: `Batch Project ${index + 1}`, reference: `BATCH-${index + 1}`, clientId: "a", clientName: "Client A", status: "completed" })),
		],
		isPending: false,
		isError: false,
		refetch: vi.fn(),
	}),
}));

vi.mock("@/hooks/useAuth", () => ({
	useAuth: () => ({ user: { id: "user-1" }, profile: { roles: { name: "admin" } }, loading: false }),
}));

vi.mock("../services/packaging", () => ({
	fetchComparisonPackages: vi.fn(async () => [
		{ id: "pkg-1", package_number: 1, description: "Electrical panel" },
		{ id: "pkg-2", package_number: 2, description: "Transformer" },
	]),
	fetchComparisonBoxes: vi.fn(async (packageId: string) => packageId === "pkg-1" ? [
		{ id: "box-1", instance_number: 1, ipac_reference: "IPAC-BOX01" },
		{ id: "box-2", instance_number: 2, ipac_reference: "IPAC-BOX02" },
	] : []),
	fetchComparisonSpecifications: vi.fn(async (_orderId: string, packageId: string) => packageId === "pkg-1"
		? { original: { quantity: 7, box_type: { id: "plywood", label: "Box Plywood" }, packing_type: { id: "contact", label: "Contact Wood" }, sei_category: { id: 6, label: "SEI.4" }, sei_protection: { id: 0, label: "no · no sei protection" }, internal_length: 160, internal_width: 90, internal_height: 110, external_length: 166, external_width: 96, external_height: 116, net_weight: 250, tare: 50, gross_weight: 300 }, final: { quantity: 8, box_type: { id: "crated", label: "Box Crated" }, packing_type: { id: "contact", label: "Contact Wood" }, sei_category: { id: 6, label: "SEI.4" }, sei_protection: null, internal_length: 161, internal_width: 90, internal_height: 0, external_length: null, external_width: 97.25, external_height: 117, net_weight: 260, tare: 45, gross_weight: null } }
		: { original: { quantity: 1, box_type: { id: "plywood", label: "Box Plywood" }, packing_type: { id: "contact", label: "Contact Wood" }, sei_category: { id: 6, label: "SEI.4" }, sei_protection: { id: 3, label: "b · Runoff water or HSF/DFS" }, internal_length: 230, internal_width: 140, internal_height: 150, external_length: 235, external_width: 145, external_height: 155, net_weight: 120, tare: 20, gross_weight: 140 }, final: null }),
}));

let client: QueryClient;
function renderHome() {
	client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
	return render(<QueryClientProvider client={client}><CostComparisonHome /></QueryClientProvider>);
}

afterEach(() => {
	cleanup();
	client?.clear();
	window.localStorage.removeItem(STAGE_PREFERENCE_KEY);
	window.localStorage.removeItem(BOX_STAGE_PREFERENCE_KEY);
	vi.clearAllMocks();
});

describe("CostComparisonHome", () => {
	it("defaults to the database source and filters projects by reference", () => {
		renderHome();
		expect(screen.getByRole("button", { name: "Existing Database" }).getAttribute("aria-pressed")).toBe("true");
		expect(screen.getByText("Compare planned and actual production costs.")).toBeTruthy();
		fireEvent.change(screen.getByRole("searchbox"), { target: { value: "IPAC-002" } });
		expect(screen.queryByRole("button", { name: "Project Alpha" })).toBeNull();
		expect(screen.getByRole("button", { name: "Project Beta" })).toBeTruthy();
	});
	it("selects a project and restores the source picker on change", async () => {
		renderHome();
		fireEvent.click(screen.getByRole("button", { name: "Select Project Alpha" }));
		const change = await screen.findByRole("button", { name: "Change source" });
		expect(screen.getAllByText("Project Alpha").length).toBeGreaterThan(0);
		expect(screen.getByText("IPAC-001 · Client A · completed")).toBeTruthy();
		fireEvent.click(change);
		await screen.findByRole("button", { name: "Existing Database" });
		expect(screen.getByRole("table")).toBeTruthy();
	});
	it("keeps all three result columns visible when the comparison controls collapse and expand", async () => {
		renderHome();
		fireEvent.click(screen.getByRole("button", { name: "Select Project Alpha" }));
		const collapse = await screen.findByRole("button", { name: "Collapse control panel" });
		const excel = screen.getByRole("heading", { name: "Original Excel" });
		const database = screen.getByRole("heading", { name: "Final Production" });
		const variance = screen.getByRole("heading", { name: "Variance" });
		const controls = document.getElementById(collapse.getAttribute("aria-controls") ?? "");
		expect(collapse.getAttribute("aria-expanded")).toBe("true");
		expect(controls?.hidden).toBe(false);

		fireEvent.click(collapse);
		const expand = screen.getByRole("button", { name: "Expand control panel" });
		expect(expand.getAttribute("aria-expanded")).toBe("false");
		expect(controls?.hidden).toBe(true);
		expect(screen.getByRole("heading", { name: "Original Excel" })).toBe(excel);
		expect(screen.getByRole("heading", { name: "Final Production" })).toBe(database);
		expect(screen.getByRole("heading", { name: "Variance" })).toBe(variance);

		fireEvent.click(expand);
		expect(screen.getByRole("button", { name: "Collapse control panel" }).getAttribute("aria-expanded")).toBe("true");
		expect(controls?.hidden).toBe(false);
	});
	it("reorders and hides stages and subsections without discarding selected data", async () => {
		renderHome();
		fireEvent.click(screen.getByRole("button", { name: "Select Project Alpha" }));
		await screen.findByRole("option", { name: "Package 1 · Electrical panel" });
		fireEvent.change(screen.getByRole("combobox", { name: "Package" }), { target: { value: "pkg-1" } });
		fireEvent.click(screen.getByRole("button", { name: "Box" }));
		await screen.findByRole("option", { name: "Box 1 · IPAC-BOX01" });
		fireEvent.change(screen.getByRole("combobox", { name: "Box" }), { target: { value: "box-1" } });
		await screen.findByText("160 cm");
		const results = screen.getByRole("region", { name: "Comparison results" });
		const titles = () => Array.from(results.querySelectorAll("h4"), (heading) => heading.textContent);

		fireEvent.keyDown(screen.getByRole("button", { name: "Reorder Weight" }), { key: "ArrowUp" });
		expect(titles()).toEqual(["Internal dimensions", "Weight", "External dimensions"]);
		fireEvent.click(screen.getByRole("button", { name: "Hide External dimensions" }));
		expect(titles()).toEqual(["Internal dimensions", "Weight"]);

		fireEvent.click(screen.getByRole("button", { name: "Hide Packaging Specifications" }));
		expect(within(results).queryByText("160 cm")).toBeNull();
		expect(within(results).getByText("Show a stage to view comparison results.")).toBeTruthy();
		fireEvent.click(screen.getByRole("button", { name: "Show Packaging Specifications" }));
		expect(titles()).toEqual(["Internal dimensions", "Weight"]);
		expect(fetchComparisonSpecifications).toHaveBeenCalledTimes(1);

		const weightHandle = screen.getByRole("button", { name: "Reorder Weight" });
		const collapseStage = screen.getByRole("button", { name: "Collapse Packaging Specifications" });
		const stageDetails = document.getElementById(collapseStage.getAttribute("aria-controls") ?? "");
		fireEvent.click(collapseStage);
		expect(screen.queryByRole("button", { name: "Reorder Weight" })).toBeNull();
		expect(stageDetails?.getAttribute("aria-hidden")).toBe("true");
		expect(stageDetails?.hasAttribute("inert")).toBe(true);
		expect(stageDetails?.contains(weightHandle)).toBe(true);
		fireEvent.click(screen.getByRole("button", { name: "Expand Packaging Specifications" }));
		expect(stageDetails?.getAttribute("aria-hidden")).toBe("false");
		expect(stageDetails?.hasAttribute("inert")).toBe(false);
		expect(screen.getByRole("button", { name: "Reorder Weight" })).toBe(weightHandle);
		fireEvent.keyDown(screen.getByRole("button", { name: "Reorder Packaging Specifications" }), { key: "ArrowDown" });
		const stageList = screen.getByRole("list", { name: "Stage order" });
		expect(within(stageList.children[0] as HTMLElement).getByRole("button", { name: "Reorder Manufacturing" })).toBeTruthy();
		expect((screen.getByRole("button", { name: "Unavailable: Manufacturing" }) as HTMLButtonElement).disabled).toBe(true);

		await waitFor(() => {
			const saved = JSON.parse(window.localStorage.getItem(BOX_STAGE_PREFERENCE_KEY) ?? "[]");
			expect(saved[0].id).toBe("manufacturing");
			expect(saved[1].sections.map((section: { id: string; visible: boolean }) => [section.id, section.visible])).toEqual([
				["internal-dimensions", true], ["weight", true], ["external-dimensions", false],
			]);
		});
		fireEvent.click(screen.getByRole("button", { name: "Change source" }));
		fireEvent.click(await screen.findByRole("button", { name: "Select Project Alpha" }));
		fireEvent.click(await screen.findByRole("button", { name: "Box" }));
		expect(await screen.findByRole("button", { name: "Show External dimensions" })).toBeTruthy();
		fireEvent.click(screen.getByRole("button", { name: "Reset stage arrangement" }));
		expect(screen.getByRole("button", { name: "Hide External dimensions" })).toBeTruthy();
	});
	it("switches package and box scopes while keeping selections and preferences independent", async () => {
		renderHome();
		fireEvent.click(screen.getByRole("button", { name: "Select Project Alpha" }));
		const level = await screen.findByRole("group", { name: "Comparison level" });
		const packageButton = within(level).getByRole("button", { name: "Package" });
		const boxButton = within(level).getByRole("button", { name: "Box" });
		expect(packageButton.getAttribute("aria-pressed")).toBe("true");
		await screen.findByRole("option", { name: "Package 1 · Electrical panel" });
		const packageSelect = screen.getByRole("combobox", { name: "Package" }) as HTMLSelectElement;
		fireEvent.change(packageSelect, { target: { value: "pkg-1" } });
		await screen.findByText("Box Plywood");
		expect(fetchComparisonBoxes).not.toHaveBeenCalled();
		fireEvent.click(screen.getByRole("button", { name: "Hide General" }));
		const results = screen.getByRole("region", { name: "Comparison results" });
		const titles = () => Array.from(results.querySelectorAll("h4"), (heading) => heading.textContent);
		expect(titles()).toEqual(["SEI classification"]);
		const headers = ["Original Excel", "Final Production", "Variance"].map((name) => within(results).getByRole("heading", { name }));

		fireEvent.click(boxButton);
		expect(boxButton.getAttribute("aria-pressed")).toBe("true");
		expect(screen.getByRole("combobox", { name: "Package" })).toBe(packageSelect);
		expect(packageSelect.value).toBe("pkg-1");
		await screen.findByRole("option", { name: "Box 1 · IPAC-BOX01" });
		expect(within(results).getByText("Select a box to compare.")).toBeTruthy();
		expect(titles()).toEqual([]);
		const boxSelect = screen.getByRole("combobox", { name: "Box" }) as HTMLSelectElement;
		fireEvent.change(boxSelect, { target: { value: "box-1" } });
		await screen.findByText("160 cm");
		expect(titles()).toEqual(["Internal dimensions", "External dimensions", "Weight"]);
		expect(screen.queryByRole("button", { name: "Reorder General" })).toBeNull();
		expect(fetchComparisonBoxes).toHaveBeenCalledWith("pkg-1", expect.anything());
		fireEvent.keyDown(screen.getByRole("button", { name: "Reorder Weight" }), { key: "ArrowUp" });
		fireEvent.click(screen.getByRole("button", { name: "Hide External dimensions" }));
		expect(titles()).toEqual(["Internal dimensions", "Weight"]);

		fireEvent.click(packageButton);
		expect(packageSelect.value).toBe("pkg-1");
		expect(screen.queryByRole("combobox", { name: "Box" })).toBeNull();
		expect(titles()).toEqual(["SEI classification"]);
		expect(screen.getByRole("button", { name: "Show General" })).toBeTruthy();
		expect(screen.queryByText("160 cm")).toBeNull();
		for (const heading of headers) expect(within(results).getByRole("heading", { name: heading.textContent ?? "" })).toBe(heading);

		fireEvent.click(boxButton);
		expect((screen.getByRole("combobox", { name: "Box" }) as HTMLSelectElement).value).toBe("box-1");
		expect(titles()).toEqual(["Internal dimensions", "Weight"]);
		fireEvent.change(screen.getByRole("combobox", { name: "Box" }), { target: { value: "box-2" } });
		expect(screen.getByText("160 cm")).toBeTruthy();
		expect(fetchComparisonPackages).toHaveBeenCalledTimes(1);
		expect(fetchComparisonBoxes).toHaveBeenCalledTimes(1);
		expect(fetchComparisonSpecifications).toHaveBeenCalledTimes(1);
		await waitFor(() => {
			const savedBox = JSON.parse(window.localStorage.getItem(BOX_STAGE_PREFERENCE_KEY) ?? "[]");
			const savedPackage = JSON.parse(window.localStorage.getItem(STAGE_PREFERENCE_KEY) ?? "[]");
			expect(savedBox[0].sections.find((section: { id: string }) => section.id === "external-dimensions").visible).toBe(false);
			expect(savedPackage[0].sections.find((section: { id: string }) => section.id === "general").visible).toBe(false);
		});
		fireEvent.click(screen.getByRole("button", { name: "Reset stage arrangement" }));
		fireEvent.click(packageButton);
		expect(screen.getByRole("button", { name: "Show General" })).toBeTruthy();
	});
	it("migrates legacy package arrangement into separate package and box preferences", async () => {
		window.localStorage.setItem(STAGE_PREFERENCE_KEY, JSON.stringify([
			{ id: "packaging", sections: [
				{ id: "weight", visible: false },
				{ id: "sei-classification", visible: true },
				{ id: "general", visible: false },
			] },
		]));
		renderHome();
		fireEvent.click(screen.getByRole("button", { name: "Select Project Alpha" }));
		expect(await screen.findByRole("button", { name: "Show General" })).toBeTruthy();
		fireEvent.click(screen.getByRole("button", { name: "Box" }));
		expect(screen.getByRole("button", { name: "Show Weight" })).toBeTruthy();
		const subsections = screen.getByRole("list", { name: "Packaging Specifications subsections" });
		expect(within(subsections.children[0] as HTMLElement).getByRole("button", { name: "Reorder Weight" })).toBeTruthy();
	});
	it("compares package values and per-box measurements with shared variance columns", async () => {
		renderHome();
		fireEvent.click(screen.getByRole("button", { name: "Select Project Alpha" }));
		const packageSelect = await screen.findByRole("combobox", { name: "Package" }) as HTMLSelectElement;
		await screen.findByRole("option", { name: "Package 1 · Electrical panel" });
		expect(fetchComparisonPackages).toHaveBeenCalledWith("1", expect.anything());
		expect(fetchComparisonSpecifications).not.toHaveBeenCalled();
		expect(screen.getByRole("heading", { name: "Original Excel" })).toBeTruthy();
		expect(screen.getByRole("heading", { name: "Final Production" })).toBeTruthy();

		expect(screen.queryByRole("combobox", { name: "Box" })).toBeNull();
		fireEvent.change(packageSelect, { target: { value: "pkg-1" } });
		await screen.findByText("Box Plywood");
		const results = screen.getByRole("region", { name: "Comparison results" });
		expect(Array.from(results.querySelectorAll("h4"), (heading) => heading.textContent)).toEqual([
			"General",
			"SEI classification",
		]);
		// Every row uses the same fixed original/final/variance geometry.
		const packageRows = within(results).getAllByRole("group");
		expect(packageRows.map((row) => Array.from(row.children, (cell) => cell.textContent))).toEqual([
			["Quantity", "7", "8", "+1"],
			["Box type", "Box Plywood", "Box Crated", "Changed"],
			["Packing type", "Contact Wood", "Contact Wood", "Unchanged"],
			["Category", "SEI.4", "SEI.4", "Unchanged"],
			["Protection index", "no · no sei protection", "Not recorded", "—"],
		]);
		expect(within(packageRows[0]).getByText("+1").classList.contains("text-success-800")).toBe(true);
		expect(within(packageRows[1]).getByText("Changed").classList.contains("text-danger-800")).toBe(true);
		expect(within(packageRows[2]).getByText("Unchanged").classList.contains("text-app-text-muted")).toBe(true);
		expect(within(packageRows[4]).getByText("no · no sei protection").classList.contains("bg-warning-500/10")).toBe(true);
		expect(fetchComparisonSpecifications).toHaveBeenCalledWith("1", "pkg-1", expect.anything());
		fireEvent.click(screen.getByRole("button", { name: "Box" }));
		await screen.findByRole("option", { name: "Box 1 · IPAC-BOX01" });
		fireEvent.change(screen.getByRole("combobox", { name: "Box" }), { target: { value: "box-1" } });
		await screen.findByText("160 cm");
		expect(Array.from(results.querySelectorAll("h4"), (heading) => heading.textContent)).toEqual([
			"Internal dimensions", "External dimensions", "Weight",
		]);
		const rows = within(results).getAllByRole("group");
		expect(rows.map((row) => Array.from(row.children, (cell) => cell.textContent))).toEqual([
			["Length", "160 cm", "161 cm", "+1 cm"],
			["Width", "90 cm", "90 cm", "0 cm"],
			["Height", "110 cm", "0 cm", "-110 cm"],
			["Length", "166 cm", "Not recorded", "—"],
			["Width", "96 cm", "97.25 cm", "+1.25 cm"],
			["Height", "116 cm", "117 cm", "+1 cm"],
			["Net weight", "250 kg", "260 kg", "+10 kg"],
			["Tare weight", "50 kg", "45 kg", "-5 kg"],
			["Gross weight", "300 kg", "Not recorded", "—"],
		]);
		expect(within(rows[0]).getByText("160 cm").classList.contains("bg-warning-500/10")).toBe(true);
		expect(within(rows[0]).getByText("161 cm").classList.contains("bg-success-500/10")).toBe(true);
		expect(within(rows[2]).getByText("0 cm").classList.contains("bg-success-500/10")).toBe(true);
		expect(within(rows[0]).getByText("+1 cm").classList.contains("text-success-800")).toBe(true);
		expect(within(rows[2]).getByText("-110 cm").classList.contains("text-danger-800")).toBe(true);
		expect(within(rows[1]).getByText("0 cm").classList.contains("text-app-text-muted")).toBe(true);
		expect(within(rows[3]).getByText("Not recorded").classList.contains("text-app-text-muted")).toBe(true);
		expect(within(rows[3]).getByLabelText("Variance unavailable").parentElement?.classList.contains("text-app-text-muted")).toBe(true);

		fireEvent.change(packageSelect, { target: { value: "pkg-2" } });
		await screen.findByText("230 cm");
		expect(screen.queryByText("160 cm")).toBeNull();
		expect(screen.getByText("235 cm")).toBeTruthy();
		expect(screen.getByRole("option", { name: "No physical boxes" })).toBeTruthy();
		expect(screen.getByText("No physical boxes yet. Showing dimensions and weights from the package template.")).toBeTruthy();
		expect(screen.getAllByText("Not recorded")).toHaveLength(9);
		expect(screen.getAllByLabelText("Variance unavailable")).toHaveLength(9);
		expect(fetchComparisonSpecifications).toHaveBeenCalledWith("1", "pkg-2", expect.anything());

		fireEvent.change(packageSelect, { target: { value: "pkg-1" } });
		await screen.findByRole("option", { name: "Box 1 · IPAC-BOX01" });
		expect((screen.getByRole("combobox", { name: "Box" }) as HTMLSelectElement).value).toBe("");
		expect(screen.queryByText("160 cm")).toBeNull();
		fireEvent.change(screen.getByRole("combobox", { name: "Box" }), { target: { value: "box-1" } });
		await screen.findByText("160 cm");
		expect(fetchComparisonSpecifications).toHaveBeenCalledTimes(2);
	});
	it("Back restores the project table, search, client and page without reopening the source selector", async () => {
		renderHome();
		fireEvent.change(screen.getByRole("searchbox"), { target: { value: "Batch" } });
		fireEvent.change(screen.getByRole("combobox", { name: "Filter by client" }), { target: { value: "a" } });
		fireEvent.click(screen.getByRole("button", { name: "Next" }));
		expect(screen.getByText("11–12 of 12")).toBeTruthy();
		fireEvent.click(screen.getByRole("button", { name: "Select Batch Project 11" }));
		fireEvent.click(await screen.findByRole("button", { name: "Back" }));
		const search = await screen.findByRole("searchbox") as HTMLInputElement;
		expect(search.value).toBe("Batch");
		expect((screen.getByRole("combobox", { name: "Filter by client" }) as HTMLSelectElement).value).toBe("a");
		expect(screen.getByText("11–12 of 12")).toBeTruthy();
		expect(screen.getByRole("button", { name: "Select Batch Project 11" })).toBeTruthy();
		expect(screen.queryByRole("group", { name: "Analysis source" })).toBeNull();
		fireEvent.click(screen.getByRole("button", { name: "Change source" }));
		expect(screen.getByRole("button", { name: "Existing Database" }).getAttribute("aria-pressed")).toBe("true");
	});
	it("updates the selected state while switching between sources", async () => {
		renderHome();
		const excel = screen.getByRole("button", { name: "Excel Workbook" });
		const project = screen.getByRole("button", { name: "Existing Database" });
		expect(project.getAttribute("aria-pressed")).toBe("true");
		expect(excel.getAttribute("aria-pressed")).toBe("false");
		fireEvent.click(excel);
		expect(excel.getAttribute("aria-pressed")).toBe("true");
		expect(project.getAttribute("aria-pressed")).toBe("false");
		await screen.findByText("Drop your Excel workbook here");
		fireEvent.click(project);
		await screen.findByRole("table");
		expect(project.getAttribute("aria-pressed")).toBe("true");
	});
	it("switches to Excel and selects a local workbook without parsing", async () => {
		renderHome();
		fireEvent.click(screen.getByRole("button", { name: "Excel Workbook" }));
		await screen.findByText("Drop your Excel workbook here");
		const input = screen.getByLabelText("Excel workbook", { exact: true });
		fireEvent.change(input, { target: { files: [new File(["not excel data"], "invalid.txt")] } });
		expect(screen.getByRole("alert").textContent).toContain(".xlsx");
		fireEvent.change(input, { target: { files: [new File(["sample"], "quotation.xlsx")] } });
		await screen.findByRole("button", { name: "Change source" });
		await waitFor(() => expect(screen.getByText("quotation.xlsx")).toBeTruthy());
		expect(screen.getByText("Analysis is not available yet.")).toBeTruthy();
		expect(screen.getByRole("heading", { name: "Original Excel" })).toBeTruthy();
		expect(screen.getByRole("heading", { name: "Final Production" })).toBeTruthy();
		fireEvent.click(screen.getByRole("button", { name: "Back" }));
		await screen.findByText("Drop your Excel workbook here");
		expect(screen.queryByRole("group", { name: "Analysis source" })).toBeNull();
	});
});
