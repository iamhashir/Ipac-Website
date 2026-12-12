import { analyticsModules } from "../config/modules";
import { AnalyticsBreadcrumb } from "./AnalyticsBreadcrumb";
import { AnalyticsModuleCard } from "./AnalyticsModuleCard";

export function AnalyticsHub() {
	return (
		<>
			<AnalyticsBreadcrumb />
			<header className="mb-8 border-b border-app-border pb-7">
				<p className="mb-2 text-xs font-semibold uppercase tracking-widest text-app-text-muted">Operations intelligence</p>
				<h1 className="text-3xl font-bold tracking-tight text-app-text-strong sm:text-4xl">Analytics</h1>
				<p className="mt-3 max-w-2xl text-app-text-muted">Explore production performance and understand the difference between planning and execution.</p>
			</header>
			<div className="grid gap-5 lg:grid-cols-2">
				{analyticsModules.map((module) => <AnalyticsModuleCard key={module.id} module={module} />)}
			</div>
		</>
	);
}
