import { createFileRoute } from "@tanstack/react-router";
import { CostComparisonHome } from "@/features/analytics/cost-comparison/components/CostComparisonHome";
export const Route = createFileRoute("/_admin/analytics/cost-comparison/")({ component: CostComparisonHome, head: () => ({ meta: [{ title: "Cost Comparison | IPAC" }] }) });
