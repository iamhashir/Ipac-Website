import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import type { analyticsModules } from "../config/modules";

export function AnalyticsModuleCard({ module }: { module: (typeof analyticsModules)[number] }) {
	const Icon = module.icon;
	return (
		<Link to={module.route} className="group flex min-h-52 flex-col rounded-2xl border border-app-border bg-app-surface p-6 transition-colors hover:border-primary-500 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary-500">
			<div className="flex items-center justify-between">
				<span className="rounded-xl bg-primary-100 p-3 text-primary-700 dark:bg-primary-950 dark:text-primary-300"><Icon className="size-6" aria-hidden="true" /></span>
				<ArrowUpRight className="size-5 text-app-text-muted group-hover:text-app-text-strong" aria-hidden="true" />
			</div>
			<h2 className="mt-5 text-xl font-semibold text-app-text-strong">{module.title}</h2>
			<p className="mt-2 flex-1 text-sm leading-6 text-app-text-muted">{module.description}</p>
			<span className="mt-5 border-t border-app-border pt-4 text-sm font-semibold text-primary-700 dark:text-primary-300">Explore module</span>
		</Link>
	);
}
