// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { analyticsModules } from "../config/modules";
import { AnalyticsHub } from "./AnalyticsHub";

vi.mock("@tanstack/react-router", () => ({
	Link: ({ to, children, className }: { to: string; children: ReactNode; className?: string }) => (
		<a href={to} className={className}>{children}</a>
	),
}));

afterEach(cleanup);

describe("AnalyticsHub", () => {
	it("renders the six approved modules and page copy", () => {
		render(<AnalyticsHub />);
		expect(screen.getByRole("heading", { name: "Analytics", level: 1 })).toBeTruthy();
		expect(screen.getByText("Production and cost analysis")).toBeTruthy();
		expect(screen.getAllByRole("heading", { level: 2 }).map((heading) => heading.textContent)).toEqual([
			"Cost Comparison",
			"Material Analysis",
			"Manpower Analysis",
			"Profitability",
			"Additional Costs",
			"Packaging Statistics",
		]);
		for (const module of analyticsModules) {
			expect(screen.getByText(module.description)).toBeTruthy();
		}
		expect(screen.queryByText("Operations intelligence")).toBeNull();
		expect(screen.queryByText("Explore module")).toBeNull();
	});

	it("links only Cost Comparison and marks the other five as in development", () => {
		render(<AnalyticsHub />);
		const links = screen.getAllByRole("link");
		expect(links).toHaveLength(1);
		expect(links[0].getAttribute("href")).toBe("/analytics/cost-comparison");
		expect(links[0].textContent).toContain("Cost Comparison");
		expect(screen.getByText("Open")).toBeTruthy();
		expect(screen.getAllByRole("article")).toHaveLength(5);
		expect(screen.getAllByText("In development")).toHaveLength(5);
	});
});
