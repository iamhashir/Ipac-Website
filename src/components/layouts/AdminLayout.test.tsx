// @vitest-environment jsdom

import {
	createMemoryHistory,
	createRootRoute,
	createRoute,
	createRouter,
	Outlet,
	RouterProvider,
} from "@tanstack/react-router";
import {
	act,
	cleanup,
	fireEvent,
	render,
	screen,
	waitFor,
} from "@testing-library/react";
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
	window.localStorage.removeItem("ipac-admin-sidebar");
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
	window.localStorage.removeItem("ipac-admin-sidebar");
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
		const sidebarWrapperClass = sidebar.parentElement?.className;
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
		expect(sidebar.parentElement?.className).toBe(sidebarWrapperClass);
		expect(screen.getByRole("main")).toBe(workspace);
	});

	it("collapses and expands without replacing the sidebar or workspace, including between pages", async () => {
		const router = setup();
		await screen.findByRole("heading", { name: "Dashboard page" });
		const sidebar = screen.getByRole("complementary");
		const workspace = screen.getByRole("main");
		const toggle = screen.getByRole("button", { name: "Collapse sidebar" });
		expect(toggle.getAttribute("aria-expanded")).toBe("true");
		expect(sidebar.getAttribute("data-state")).toBe("expanded");

		fireEvent.click(toggle);
		expect(screen.getByRole("button", { name: "Expand sidebar" })).toBe(toggle);
		expect(toggle.getAttribute("aria-expanded")).toBe("false");
		expect(sidebar.getAttribute("data-state")).toBe("collapsed");
		expect(window.localStorage.getItem("ipac-admin-sidebar")).toBe("collapsed");
		expect(
			screen.getByRole("link", { name: "Orders" }).hasAttribute("title"),
		).toBe(false);
		expect(screen.getByRole("button", { name: "Sign Out" })).toBeTruthy();

		await act(async () => {
			await router.navigate({ to: "/orders" });
		});
		await screen.findByRole("heading", { name: "Orders page" });
		expect(screen.getByRole("complementary")).toBe(sidebar);
		expect(screen.getByRole("main")).toBe(workspace);
		expect(sidebar.getAttribute("data-state")).toBe("collapsed");
		expect(
			screen.getByRole("link", { name: "Orders" }).getAttribute("aria-current"),
		).toBe("page");

		fireEvent.click(toggle);
		expect(sidebar.getAttribute("data-state")).toBe("expanded");
		expect(screen.getByRole("button", { name: "Collapse sidebar" })).toBe(
			toggle,
		);
		expect(window.localStorage.getItem("ipac-admin-sidebar")).toBe("expanded");
	});

	it("drags continuously, then snaps closed or open and persists only the selected state", async () => {
		setup();
		await screen.findByRole("heading", { name: "Dashboard page" });
		const sidebar = screen.getByRole("complementary");
		const handle = screen.getByRole("separator", { name: "Resize sidebar" });
		const workspace = screen.getByRole("main");
		const store = vi.spyOn(Storage.prototype, "setItem");
		const pointer = { pointerId: 1, isPrimary: true, button: 0 };

		fireEvent.pointerDown(handle, { ...pointer, clientX: 256 });
		expect(handle.getAttribute("data-dragging")).toBe("true");
		fireEvent.pointerMove(handle, { ...pointer, clientX: 120 });
		await waitFor(() => expect(sidebar.style.width).toBe("7.5rem"));
		expect(sidebar.getAttribute("data-state")).toBe("expanded");
		expect(store).not.toHaveBeenCalled();
		fireEvent.pointerUp(handle, { ...pointer, clientX: 120 });
		expect(handle.getAttribute("data-dragging")).toBe("false");
		expect(sidebar.getAttribute("data-state")).toBe("collapsed");
		expect(store).toHaveBeenCalledExactlyOnceWith(
			"ipac-admin-sidebar",
			"collapsed",
		);
		await waitFor(() => expect(sidebar.style.width).toBe("4.5rem"), {
			timeout: 2000,
		});

		store.mockClear();
		fireEvent.pointerDown(handle, { ...pointer, clientX: 72 });
		fireEvent.pointerMove(handle, { ...pointer, clientX: 400 });
		await waitFor(() => expect(sidebar.style.width).toBe("16rem"));
		expect(sidebar.getAttribute("data-state")).toBe("collapsed");
		expect(store).not.toHaveBeenCalled();
		fireEvent.pointerUp(handle, { ...pointer, clientX: 400 });
		expect(sidebar.getAttribute("data-state")).toBe("expanded");
		expect(store).toHaveBeenCalledExactlyOnceWith(
			"ipac-admin-sidebar",
			"expanded",
		);
		expect(screen.getByRole("complementary")).toBe(sidebar);
		expect(screen.getByRole("main")).toBe(workspace);
	});

	it("snaps back for short drags and cancels when capture is lost or Escape is pressed", async () => {
		setup();
		await screen.findByRole("heading", { name: "Dashboard page" });
		const sidebar = screen.getByRole("complementary");
		const handle = screen.getByRole("separator", { name: "Resize sidebar" });
		const pointer = { pointerId: 1, isPrimary: true, button: 0 };
		const store = vi.spyOn(Storage.prototype, "setItem");

		for (const cancel of ["release", "cancel", "lost", "escape"]) {
			fireEvent.pointerDown(handle, { ...pointer, clientX: 256 });
			fireEvent.pointerMove(handle, {
				...pointer,
				clientX: cancel === "release" ? 200 : 20,
			});
			await waitFor(() =>
				expect(sidebar.style.width).toBe(
					cancel === "release" ? "12.5rem" : "4.5rem",
				),
			);
			if (cancel === "release")
				fireEvent.pointerUp(handle, { ...pointer, clientX: 200 });
			if (cancel === "cancel") fireEvent.pointerCancel(handle, pointer);
			if (cancel === "lost") fireEvent.lostPointerCapture(handle, pointer);
			if (cancel === "escape") fireEvent.keyDown(handle, { key: "Escape" });
			expect(handle.getAttribute("data-dragging")).toBe("false");
			expect(sidebar.getAttribute("data-state")).toBe("expanded");
			await waitFor(() => expect(sidebar.style.width).toBe("16rem"), {
				timeout: 2000,
			});
		}
		expect(store).not.toHaveBeenCalled();
	}, 10000);

	it("supports keyboard resizing and suppresses tooltips during divider drags", async () => {
		setup();
		await screen.findByRole("heading", { name: "Dashboard page" });
		const handle = screen.getByRole("separator", { name: "Resize sidebar" });
		const orders = screen.getByRole("link", { name: "Orders" });
		const pointer = { pointerId: 1, isPrimary: true, button: 0 };
		fireEvent.mouseEnter(orders);
		expect(screen.getByRole("tooltip").textContent).toBe("Orders");
		fireEvent.pointerDown(handle, { ...pointer, clientX: 256 });
		expect(screen.queryByRole("tooltip")).toBeNull();
		fireEvent.mouseEnter(orders);
		expect(screen.queryByRole("tooltip")).toBeNull();
		fireEvent.pointerCancel(handle, pointer);
		fireEvent.mouseEnter(orders);
		expect(screen.getByRole("tooltip").textContent).toBe("Orders");

		fireEvent.keyDown(handle, { key: "ArrowLeft" });
		expect(screen.getByRole("button", { name: "Expand sidebar" })).toBeTruthy();
		expect(handle.getAttribute("aria-valuetext")).toBe("Collapsed");
		fireEvent.keyDown(handle, { key: "End" });
		expect(
			screen.getByRole("button", { name: "Collapse sidebar" }),
		).toBeTruthy();
		expect(handle.getAttribute("aria-valuetext")).toBe("Expanded");
	});

	it("shows one instant tooltip in expanded and collapsed modes", async () => {
		setup();
		await screen.findByRole("heading", { name: "Dashboard page" });
		const orders = screen.getByRole("link", { name: "Orders" });
		const dashboard = screen.getByRole("link", { name: "Dashboard" });
		const sidebar = screen.getByRole("complementary");

		for (const collapsed of [false, true]) {
			expect(sidebar.getAttribute("data-state")).toBe(
				collapsed ? "collapsed" : "expanded",
			);
			fireEvent.mouseEnter(orders);
			const tip = screen.getByRole("tooltip");
			expect(tip.textContent).toBe("Orders");
			expect(sidebar.contains(tip)).toBe(false);
			expect(orders.getAttribute("aria-describedby")).toBe(tip.id);
			expect(orders.hasAttribute("title")).toBe(false);

			fireEvent.mouseLeave(orders);
			expect(screen.queryByRole("tooltip")).toBeNull();
			fireEvent.mouseEnter(dashboard);
			expect(screen.getAllByRole("tooltip")).toHaveLength(1);
			expect(screen.getByRole("tooltip").textContent).toBe("Dashboard");
			fireEvent.keyDown(window, { key: "Escape" });
			expect(screen.queryByRole("tooltip")).toBeNull();

			const signOut = screen.getByRole("button", { name: "Sign Out" });
			fireEvent.mouseEnter(signOut);
			expect(screen.getByRole("tooltip").textContent).toBe("Sign Out");
			fireEvent.mouseLeave(signOut);

			fireEvent.mouseEnter(screen.getByText("Test Staff"));
			expect(screen.getByRole("tooltip").textContent).toBe(
				"Test Staff · admin",
			);
			fireEvent.mouseLeave(screen.getByText("Test Staff"));

			const toggle = screen.getByRole("button", {
				name: collapsed ? "Expand sidebar" : "Collapse sidebar",
			});
			fireEvent.mouseEnter(toggle);
			expect(screen.getByRole("tooltip").textContent).toBe(
				collapsed ? "Expand sidebar" : "Collapse sidebar",
			);
			fireEvent.click(toggle);
			expect(screen.queryByRole("tooltip")).toBeNull();
		}
	});

	it("shows tooltips for keyboard focus and dismisses them on blur", async () => {
		setup();
		await screen.findByRole("heading", { name: "Dashboard page" });
		const orders = screen.getByRole("link", { name: "Orders" });
		act(() => orders.focus());
		expect(screen.getByRole("tooltip").textContent).toBe("Orders");
		act(() => orders.blur());
		expect(screen.queryByRole("tooltip")).toBeNull();
	});

	it("restores the saved collapsed preference on a new admin shell", async () => {
		window.localStorage.setItem("ipac-admin-sidebar", "collapsed");
		setup();
		await screen.findByRole("button", { name: "Expand sidebar" });
		expect(screen.getByRole("complementary").getAttribute("data-state")).toBe(
			"collapsed",
		);

		cleanup();
		setup("/orders");
		await screen.findByRole("button", { name: "Expand sidebar" });
		expect(screen.getByRole("complementary").getAttribute("data-state")).toBe(
			"collapsed",
		);
	});

	it("keeps the collapse control usable when local storage is unavailable", async () => {
		vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
			throw new Error("Storage unavailable");
		});
		vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
			throw new Error("Storage unavailable");
		});
		setup();
		const toggle = await screen.findByRole("button", {
			name: "Collapse sidebar",
		});
		fireEvent.click(toggle);
		expect(screen.getByRole("button", { name: "Expand sidebar" })).toBe(toggle);
		fireEvent.click(toggle);
		expect(screen.getByRole("button", { name: "Collapse sidebar" })).toBe(
			toggle,
		);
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
