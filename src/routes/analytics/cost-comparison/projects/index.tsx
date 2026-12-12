import { createFileRoute } from "@tanstack/react-router";
import { SourcePageShell } from "@/features/analytics/cost-comparison/components/SourcePageShell";
export const Route = createFileRoute("/analytics/cost-comparison/projects/")({ component: () => <SourcePageShell source="project" />, head: () => ({ meta: [{ title: "Select Project | IPAC" }] }) });
