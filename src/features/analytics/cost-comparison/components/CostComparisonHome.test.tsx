// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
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

afterEach(cleanup);

describe("CostComparisonHome", () => {
	it("defaults to the database source and filters projects by reference", () => {
		render(<CostComparisonHome />);
		expect(screen.getByRole("button", { name: "Existing Database" }).getAttribute("aria-pressed")).toBe("true");
		expect(screen.getByText("Compare planned and actual production costs.")).toBeTruthy();
		fireEvent.change(screen.getByRole("searchbox"), { target: { value: "IPAC-002" } });
		expect(screen.queryByRole("button", { name: "Project Alpha" })).toBeNull();
		expect(screen.getByRole("button", { name: "Project Beta" })).toBeTruthy();
	});
	it("selects a project and restores the source picker on change", async () => {
		render(<CostComparisonHome />);
		fireEvent.click(screen.getByRole("button", { name: "Select Project Alpha" }));
		const change = await screen.findByRole("button", { name: "Change source" });
		expect(screen.getByText("Project Alpha")).toBeTruthy();
		expect(screen.getByText("IPAC-001 · Client A · completed")).toBeTruthy();
		fireEvent.click(change);
		await screen.findByRole("button", { name: "Existing Database" });
		expect(screen.getByRole("table")).toBeTruthy();
	});
	it("keeps Excel and Database visible when the comparison controls collapse and expand", async () => {
		render(<CostComparisonHome />);
		fireEvent.click(screen.getByRole("button", { name: "Select Project Alpha" }));
		const collapse = await screen.findByRole("button", { name: "Collapse control panel" });
		const excel = screen.getByRole("heading", { name: "Excel", exact: true });
		const database = screen.getByRole("heading", { name: "Database", exact: true });
		const controls = document.getElementById(collapse.getAttribute("aria-controls") ?? "");
		expect(collapse.getAttribute("aria-expanded")).toBe("true");
		expect(controls?.hidden).toBe(false);

		fireEvent.click(collapse);
		const expand = screen.getByRole("button", { name: "Expand control panel" });
		expect(expand.getAttribute("aria-expanded")).toBe("false");
		expect(controls?.hidden).toBe(true);
		expect(screen.getByRole("heading", { name: "Excel", exact: true })).toBe(excel);
		expect(screen.getByRole("heading", { name: "Database", exact: true })).toBe(database);

		fireEvent.click(expand);
		expect(screen.getByRole("button", { name: "Collapse control panel" }).getAttribute("aria-expanded")).toBe("true");
		expect(controls?.hidden).toBe(false);
	});
	it("Back restores the project table, search, client and page without reopening the source selector", async () => {
		render(<CostComparisonHome />);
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
		render(<CostComparisonHome />);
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
		render(<CostComparisonHome />);
		fireEvent.click(screen.getByRole("button", { name: "Excel Workbook" }));
		await screen.findByText("Drop your Excel workbook here");
		const input = screen.getByLabelText("Excel workbook", { exact: true });
		fireEvent.change(input, { target: { files: [new File(["not excel data"], "invalid.txt")] } });
		expect(screen.getByRole("alert").textContent).toContain(".xlsx");
		fireEvent.change(input, { target: { files: [new File(["sample"], "quotation.xlsx")] } });
		await screen.findByRole("button", { name: "Change source" });
		await waitFor(() => expect(screen.getByText("quotation.xlsx")).toBeTruthy());
		expect(screen.getByText("Analysis is not available yet.")).toBeTruthy();
		expect(screen.getByRole("heading", { name: "Excel", exact: true })).toBeTruthy();
		expect(screen.getByRole("heading", { name: "Database", exact: true })).toBeTruthy();
		fireEvent.click(screen.getByRole("button", { name: "Back" }));
		await screen.findByText("Drop your Excel workbook here");
		expect(screen.queryByRole("group", { name: "Analysis source" })).toBeNull();
	});
});
