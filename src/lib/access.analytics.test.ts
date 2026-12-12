import { describe, expect, it } from "vitest";
import { allowedPagesForRole, canAccessPage, landingPageForRole } from "./access";

const routes = ["/analytics", "/analytics/", "/analytics/cost-comparison", "/analytics/cost-comparison/upload", "/analytics/cost-comparison/projects"];

describe("analytics access", () => {
	it.each(["admin", "director", "executive"])("allows %s on all analytics routes", (role) => {
		for (const route of routes) expect(canAccessPage(role, route)).toBe(true);
	});
	it.each(["sales", "packer", "client", "unknown", null, undefined])("denies %s on all analytics routes", (role) => {
		for (const route of routes) expect(canAccessPage(role, route)).toBe(false);
	});
	it("keeps sales access to existing pages and landing", () => {
		expect(allowedPagesForRole("sales")).toContain("/reports");
		expect(landingPageForRole("sales")).toBe("/dashboard");
		expect(canAccessPage("sales", "/orders/example")).toBe(true);
	});
	it("does not match similarly named paths", () => {
		expect(canAccessPage("admin", "/analytics-other")).toBe(false);
	});
});
