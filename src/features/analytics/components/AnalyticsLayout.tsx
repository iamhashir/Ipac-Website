import { Outlet, Link } from "@tanstack/react-router";
import { Loader2, ShieldAlert } from "lucide-react";
import { useRequirePageAccess } from "@/hooks/usePageAccess";
import { canAccessPage } from "@/lib/access";

export function AnalyticsLayout() {
	const { user, profile, loading } = useRequirePageAccess();
	if (loading || (user && !profile)) {
		return (
			<div role="status" className="flex min-h-full items-center justify-center gap-3 bg-app-bg text-app-text-muted">
				<Loader2 className="size-5 animate-spin motion-reduce:animate-none" aria-hidden="true" />
				Checking access…
			</div>
		);
	}
	if (!user || !canAccessPage(profile?.roles?.name, "/analytics")) {
		return (
			<div className="flex min-h-full flex-col items-center justify-center gap-3 bg-app-bg p-6 text-app-text">
				<ShieldAlert className="size-8" aria-hidden="true" />
				<p>Analytics access is restricted.</p>
				<Link to={user ? "/dashboard" : "/login"} className="underline">Return to your workspace</Link>
			</div>
		);
	}
	return (
		<div className="flex min-h-full min-w-0 flex-col bg-app-bg text-app-text">

			<header className="flex items-center justify-between border-b border-app-border bg-app-surface px-5 py-3 lg:hidden">
				<Link to="/dashboard" className="font-semibold text-app-text-strong">IPAC Admin</Link>
				<Link to="/analytics" className="text-sm font-semibold text-primary-700 dark:text-primary-300">Analytics</Link>
			</header>
			<div className="min-w-0 flex-1">
				<div className="mx-auto w-full min-w-0 max-w-6xl px-4 py-6 sm:px-6 sm:py-8 xl:px-10 xl:py-10">
					<Outlet />
				</div>
			</div>
		</div>
	);
}
