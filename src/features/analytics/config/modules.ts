import { Box, ChartNoAxesCombined, Layers, Scale, Truck, Users } from "lucide-react";
import type { LucideIcon } from "lucide-react";

interface ModuleDetails {
	id: string;
	title: string;
	description: string;
	icon: LucideIcon;
}

export type AnalyticsModule = ModuleDetails & (
	| { status: "available"; route: "/analytics/cost-comparison" }
	| { status: "in-development"; route?: never }
);

export const analyticsModules = [
	{
		id: "cost-comparison",
		title: "Cost Comparison",
		description: "Compare estimated and actual production costs.",
		icon: Scale,
		status: "available",
		route: "/analytics/cost-comparison",
	},
	{
		id: "material-analysis",
		title: "Material Analysis",
		description: "Review wood volume, panel area and accessory consumption.",
		icon: Layers,
		status: "in-development",
	},
	{
		id: "manpower-analysis",
		title: "Manpower Analysis",
		description: "Analyze labor costs, working hours and personnel allocation.",
		icon: Users,
		status: "in-development",
	},
	{
		id: "profitability",
		title: "Profitability",
		description: "Review project revenue, expenses and profitability.",
		icon: ChartNoAxesCombined,
		status: "in-development",
	},
	{
		id: "additional-costs",
		title: "Additional Costs",
		description: "Review operational expenses beyond manufacturing.",
		icon: Truck,
		status: "in-development",
	},
	{
		id: "packaging-statistics",
		title: "Packaging Statistics",
		description: "Analyze packaging quantities, volumes and surface areas.",
		icon: Box,
		status: "in-development",
	},
] as const satisfies readonly AnalyticsModule[];
