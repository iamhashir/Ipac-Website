import { createFileRoute } from "@tanstack/react-router";
import { AnalyticsLayout } from "@/features/analytics/components/AnalyticsLayout";
export const Route = createFileRoute("/_admin/analytics")({ component: AnalyticsLayout });
