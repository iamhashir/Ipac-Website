// @vitest-environment jsdom
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import {
	createMemoryHistory,
	createRootRoute,
	createRoute,
	createRouter,
	Outlet,
	RouterProvider,
} from "@tanstack/react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AdminLayout } from "./AdminLayout";

const authState = {
	user: { id: "staff" } as { id: string } | null,
	profile: { full_name: "Test Staff", roles: { name: "admin" } } as {
		full_name: string;
		roles: { name: string };
	} | null,
	loading: false,
	signOut: vi.fn(),
};

vi.mock("../../hooks/useAuth", () => ({
	useAuth: () => authState,
}));

// Use the real router, sidebar and access guard, but no backend or page queries.
function setup(pathname = "/dashboard") {
	const root = createRootRoute({ component: Outlet });
	const admin = createRoute({
		getParentRoute: () => root,
		id: "_admin",
		component: AdminLayout,
	});
	const dashboard = createRoute({
		getParentRoute: () => admin,
		path: "dashboard",
		component: () => <h2>Dashboard page</h2>,
	});
	const orders = createRoute({
		getParentRoute: () => admin,
		path: "orders",
		component: () => <h2>Orders page</h2>,
	});
	const analytics = createRoute({
		getParentRoute: () => admin,
		path: "analytics",
		component: Outlet,
	});
	const comparison = createRoute({
		getParentRoute: () => analytics,
		path: "cost-comparison",
		component: () => <h2>Cost comparison page</h2>,
	});
	const login = createRoute({
		getParentRoute: () => root,
		path: "login",
		component: () => <h2>Login page</h2>,
	});
	const portal = createRoute({
		getParentRoute: () => root,
		path: "portal/projects",
		component: () => <h2>Portal page</h2>,
	});

	const router = createRouter({
		routeTree: root.addChildren([
			admin.addChildren([
				dashboard,
				orders,
				analytics.addChildren([comparison]),
			]),
			login,
			portal,
		]),
		history: createMemoryHistory({ initialEntries: [pathname] }),
	});

	render(<RouterProvider router={router} />);
	return router;
}

const originalScrollTo = Object.getOwnPropertyDescriptor(
	HTMLElement.prototype,
	"scrollTo",
);
const scrollTo = vi.fn();

beforeEach(() => {
	authState.user = { id: "staff" };
	authState.profile = { full_name: "Test Staff", roles: { name: "admin" } };
	authState.loading = false;
	scrollTo.mockClear();
	vi.spyOn(window, "scrollTo").mockImplementation(() => {});
	Object.defineProperty(HTMLElement.prototype, "scrollTo", {
		configurable: true,
		value: scrollTo,
	});
});

afterEach(() => {
	cleanup();
	vi.restoreAllMocks();
	if (originalScrollTo) {
		Object.defineProperty(HTMLElement.prototype, "scrollTo", originalScrollTo);
	} else {
		Reflect.deleteProperty(HTMLElement.prototype, "scrollTo");
	}
});

describe("AdminLayout", () => {
	it("preserves one sidebar and workspace when navigating between admin pages", async () => {
		const router = setup();
		await screen.findByRole("heading", { name: "Dashboard page" });
		const sidebar = screen.getByRole("complementary");
		const workspace = screen.getByRole("main");
		scrollTo.mockClear();

		await act(async () => {
			await router.navigate({ to: "/orders" });
		});
		await screen.findByRole("heading", { name: "Orders page" });
		expect(
			screen.queryByRole("heading", { name: "Dashboard page" }),
		).toBeNull();
		expect(screen.getAllByRole("complementary")).toEqual([sidebar]);
		expect(screen.getByRole("main")).toBe(workspace);
		expect(scrollTo).toHaveBeenCalledWith({ top: 0, left: 0 });

		await act(async () => {
			await router.navigate({ to: "/analytics/cost-comparison" });
		});
		await screen.findByRole("heading", { name: "Cost comparison page" });
		expect(screen.getByRole("complementary")).toBe(sidebar);
		expect(screen.getByRole("main")).toBe(workspace);
	});

	it("keeps protected content hidden until the profile resolves", async () => {
		authState.profile = null;
		setup();
		await screen.findByRole("status", { name: "Checking access" });
		expect(screen.queryByRole("complementary")).toBeNull();
		expect(
			screen.queryByRole("heading", { name: "Dashboard page" }),
		).toBeNull();
	});

	it("redirects signed-out users to login without mounting the admin shell", async () => {
		authState.user = null;
		authState.profile = null;
		const router = setup("/orders");
		await screen.findByRole("heading", { name: "Login page" });
		expect(router.state.location.pathname).toBe("/login");
		expect(screen.queryByRole("complementary")).toBeNull();
		expect(screen.queryByRole("heading", { name: "Orders page" })).toBeNull();
	});

	it("redirects sales users from restricted analytics to the dashboard", async () => {
		authState.profile = { full_name: "Sales Staff", roles: { name: "sales" } };
		const router = setup("/analytics/cost-comparison");
		await screen.findByRole("heading", { name: "Dashboard page" });
		await waitFor(() =>
			expect(router.state.location.pathname).toBe("/dashboard"),
		);
		expect(
			screen.queryByRole("heading", { name: "Cost comparison page" }),
		).toBeNull();
		expect(screen.queryByRole("link", { name: "Analytics" })).toBeNull();
	});

	it("does not mount the admin shell on portal and login routes", async () => {
		const router = setup("/portal/projects");
		await screen.findByRole("heading", { name: "Portal page" });
		expect(screen.queryByRole("complementary")).toBeNull();

		await act(async () => {
			await router.navigate({ to: "/login" });
		});
		await screen.findByRole("heading", { name: "Login page" });
		expect(screen.queryByRole("complementary")).toBeNull();
	});
});
