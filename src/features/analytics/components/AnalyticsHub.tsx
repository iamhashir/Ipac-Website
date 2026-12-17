import { analyticsModules } from "../config/modules";
import { AnalyticsModuleCard } from "./AnalyticsModuleCard";

export function AnalyticsHub() {
	return (
		<>
			<header className="mb-8 border-b border-app-border pb-7">
				<h1 className="text-3xl font-bold tracking-tight text-app-text-strong sm:text-4xl">
					Analytics
				</h1>
				<p className="mt-3 text-app-text-muted">Production and cost analysis</p>
			</header>
			<div className="grid auto-rows-fr grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
				{analyticsModules.map((module) => (
					<AnalyticsModuleCard key={module.id} module={module} />
				))}
			</div>
		</>
	);
}
