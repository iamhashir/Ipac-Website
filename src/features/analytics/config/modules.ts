import { Scale } from "lucide-react";
import type { LucideIcon } from "lucide-react";

interface AnalyticsModule {
	id: string;
	title: string;
	description: string;
	route: "/analytics/cost-comparison";
	icon: LucideIcon;
}

export const analyticsModules = [
	{
		id: "cost-comparison",
		title: "Cost Comparison",
		description: "Compare planned packaging specifications, material consumption and actual production.",
		route: "/analytics/cost-comparison",
		icon: Scale,
	},
] as const satisfies readonly AnalyticsModule[];
