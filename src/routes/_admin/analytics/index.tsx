import { createFileRoute } from "@tanstack/react-router";
import { AnalyticsHub } from "@/features/analytics/components/AnalyticsHub";
export const Route = createFileRoute("/_admin/analytics/")({ component: AnalyticsHub, head: () => ({ meta: [{ title: "Analytics | IPAC" }] }) });
