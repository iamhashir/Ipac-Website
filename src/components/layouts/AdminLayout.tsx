import { Outlet } from "@tanstack/react-router";
import { Sidebar } from "../Sidebar";

/**
 * Shared shell for protected admin routes. Keep route access checks in the
 * routing layer; the shell owns the sidebar and the workspace scroll region.
 */
export function AdminLayout() {
	return (
		<div className="flex h-dvh min-w-0 overflow-hidden bg-neutral-50">
			<div className="h-full shrink-0 [&>aside]:h-full">
				<Sidebar />
			</div>
			<main className="min-h-0 min-w-0 flex-1 overflow-y-auto">
				<Outlet />
			</main>
		</div>
	);
}
