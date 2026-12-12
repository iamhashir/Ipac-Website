import { createFileRoute } from "@tanstack/react-router";
import { SourcePageShell } from "@/features/analytics/cost-comparison/components/SourcePageShell";
export const Route = createFileRoute("/analytics/cost-comparison/upload")({ component: () => <SourcePageShell source="excel" />, head: () => ({ meta: [{ title: "Upload Excel | IPAC" }] }) });
