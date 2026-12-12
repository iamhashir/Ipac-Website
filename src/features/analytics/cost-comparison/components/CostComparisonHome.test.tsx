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
		expect(screen.queryByRole("button", { name: "Project Alpha", exact: true })).toBeNull();
		expect(screen.getByRole("button", { name: "Project Beta", exact: true })).toBeTruthy();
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
	});
});
