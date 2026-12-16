import { Outlet, useLocation } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useRequirePageAccess } from "../../hooks/usePageAccess";
import { canAccessPage } from "../../lib/access";
import { cn } from "../../lib/cn";
import { Sidebar } from "../Sidebar";

const SIDEBAR_PREFERENCE_KEY = "ipac-admin-sidebar";

/** Persistent shell for the protected admin route tree. */
export function AdminLayout() {
	const { user, profile, loading } = useRequirePageAccess();
	const { pathname } = useLocation();
	const workspace = useRef<HTMLElement>(null);
	const [collapsed, setCollapsed] = useState(false);
	const allowed =
		!!user && !!profile && canAccessPage(profile.roles?.name, pathname);
	const isAnalytics =
		pathname === "/analytics" || pathname.startsWith("/analytics/");

	// Read after hydration so server and client render the same initial shell.
	useEffect(() => {
		try {
			setCollapsed(
				window.localStorage.getItem(SIDEBAR_PREFERENCE_KEY) === "collapsed",
			);
		} catch {
			// Storage restrictions must not prevent the sidebar from working.
		}
	}, []);

	function setSidebarCollapsed(next: boolean) {
		setCollapsed(next);
		try {
			window.localStorage.setItem(
				SIDEBAR_PREFERENCE_KEY,
				next ? "collapsed" : "expanded",
			);
		} catch {
			// The in-memory preference still survives admin navigation.
		}
	}

	// biome-ignore lint/correctness/useExhaustiveDependencies: Path changes intentionally reset the workspace scroll.
	useEffect(() => {
		workspace.current?.scrollTo({ top: 0, left: 0 });
	}, [pathname]);

	if (loading || (user && !profile)) {
		return (
			<div
				className="flex h-dvh items-center justify-center bg-neutral-50"
				role="status"
				aria-label="Checking access"
			>
				<Loader2 className="h-8 w-8 animate-spin text-primary-600 motion-reduce:animate-none" />
			</div>
		);
	}
	if (!allowed) return null;

	return (
		<div className="flex h-dvh min-w-0 overflow-hidden bg-neutral-50">
			<div
				className={cn(
					"relative h-full shrink-0 [&>aside]:h-full",
					isAnalytics && "hidden lg:block",
				)}
			>
				<Sidebar
					collapsed={collapsed}
					onCollapsedChange={setSidebarCollapsed}
				/>
			</div>
			<main ref={workspace} className="min-h-0 min-w-0 flex-1 overflow-y-auto">
				<Outlet />
			</main>
		</div>
	);
}
