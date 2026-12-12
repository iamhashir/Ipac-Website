import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import type { LucideIcon } from "lucide-react";

interface Props {
	title: string;
	description: string;
	features: readonly string[];
	action: string;
	to: "/analytics/cost-comparison/upload" | "/analytics/cost-comparison/projects";
	icon: LucideIcon;
	tone: "excel" | "project";
}
export function SourceSelectionCard({ title, description, features, action, to, icon: Icon, tone }: Props) {
	const accent = tone === "excel" ? "bg-success-100 text-success-700 dark:bg-success-950 dark:text-success-300" : "bg-primary-100 text-primary-700 dark:bg-primary-950 dark:text-primary-300";
	return (
		<Link to={to} className="group flex flex-col rounded-2xl border border-app-border bg-app-surface p-6 transition-colors hover:border-primary-500 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary-500 sm:p-7">
			<span className={`w-fit rounded-xl p-3 ${accent}`}><Icon className="size-7" aria-hidden="true" /></span>
			<h2 className="mt-5 text-xl font-semibold text-app-text-strong">{title}</h2>
			<p className="mt-2 text-sm leading-6 text-app-text-muted">{description}</p>
			<ul className="my-6 flex-1 space-y-3 border-t border-app-border pt-5 text-sm text-app-text">
				{features.map((feature) => <li key={feature} className="flex items-center gap-3"><span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-app-text-muted" />{feature}</li>)}
			</ul>
			<span className="flex items-center justify-between rounded-lg border border-app-border bg-app-surface-muted px-4 py-3 text-sm font-semibold text-app-text-strong">{action}<ArrowRight className="size-4" aria-hidden="true" /></span>
		</Link>
	);
}
