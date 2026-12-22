import { Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";

export function AnalyticsBreadcrumb({ current }: { current: "Cost Comparison" }) {
	return (
		<nav aria-label="Breadcrumb" className="mb-7 flex flex-wrap items-center gap-2 text-sm text-app-text-muted">
			<Link to="/analytics" className="hover:underline">Analytics</Link>
			<ChevronRight className="size-4" aria-hidden="true" />
			<span aria-current="page" className="font-medium text-app-text-strong">{current}</span>
		</nav>
	);
}
