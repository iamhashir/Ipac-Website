import { Link } from "@tanstack/react-router";
import { ArrowRight, Construction } from "lucide-react";
import type { AnalyticsModule } from "../config/modules";

const cardClass =
	"flex h-full min-h-56 min-w-0 flex-col overflow-hidden rounded-2xl border border-app-border bg-app-surface";

export function AnalyticsModuleCard({ module }: { module: AnalyticsModule }) {
	const Icon = module.icon;
	const available = module.status === "available";
	const details = (
		<div className="flex flex-1 flex-col p-5 sm:p-6">
			<span className={available
				? "w-fit rounded-xl bg-[#dcefe7] p-3 text-[#206c56] dark:bg-[#173d34] dark:text-[#a2dfc7]"
				: "w-fit rounded-xl border border-app-border bg-app-surface-muted p-3 text-app-text-muted"}>
				<Icon className="size-6" aria-hidden="true" />
			</span>
			<h2 className="mt-5 text-lg font-semibold tracking-tight text-app-text-strong">
				{module.title}
			</h2>
			<p className="mt-2 text-sm leading-6 text-app-text-muted">{module.description}</p>
		</div>
	);
	if (module.status === "available") {
		return (
			<Link
				to={module.route}
				className={`group ${cardClass} transition-colors hover:border-[#27866b] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#27866b]`}
			>
				{details}
				<div className="flex min-h-12 w-full items-center justify-between gap-2 bg-[#20765d] px-5 py-3 text-sm font-semibold text-white transition-colors group-hover:bg-[#195f4b] sm:px-6">
					<span>Open</span>
					<ArrowRight className="size-4" aria-hidden="true" />
				</div>
			</Link>
		);
	}
	return (
		<article className={cardClass}>
			{details}
			<div className="flex min-h-12 w-full items-center gap-2 bg-[#e8bc42] px-5 py-3 text-sm font-semibold text-[#382900] sm:px-6">
				<Construction className="size-4 shrink-0" aria-hidden="true" />
				<span>In development</span>
			</div>
		</article>
	);
}
