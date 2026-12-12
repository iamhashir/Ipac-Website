import { Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";

export function AnalyticsBreadcrumb({ current }: { current?: "Cost Comparison" | "Upload Excel" | "Select Project" }) {
	return (
		<nav aria-label="Breadcrumb" className="mb-7 flex flex-wrap items-center gap-2 text-sm text-app-text-muted">
			{current ? <Link to="/analytics" className="hover:underline">Analytics</Link> : <span aria-current="page">Analytics</span>}
			{current && <ChevronRight className="size-4" aria-hidden="true" />}
			{current && current !== "Cost Comparison" && <>
				<Link to="/analytics/cost-comparison" className="hover:underline">Cost Comparison</Link>
				<ChevronRight className="size-4" aria-hidden="true" />
			</>}
			{current && <span aria-current="page" className="font-medium text-app-text-strong">{current}</span>}
		</nav>
	);
}
