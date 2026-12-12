import { Database, FileSpreadsheet } from "lucide-react";
import { AnalyticsBreadcrumb } from "../../components/AnalyticsBreadcrumb";
import { SourceSelectionCard } from "./SourceSelectionCard";

export function CostComparisonHome() {
	return (
		<>
			<AnalyticsBreadcrumb current="Cost Comparison" />
			<header className="mb-8">
				<h1 className="text-3xl font-bold tracking-tight text-app-text-strong sm:text-4xl">Cost Comparison</h1>
				<p className="mt-3 text-app-text-muted">Choose a source to begin your analysis.</p>
			</header>
			<div className="grid gap-5 lg:grid-cols-2">
				<SourceSelectionCard title="Excel Analysis" description="Review planned packaging and quotation information from an Excel workbook." features={["Planned specifications", "Estimated material consumption", "Quotation values"]} action="Upload Excel" to="/analytics/cost-comparison/upload" icon={FileSpreadsheet} tone="excel" />
				<SourceSelectionCard title="Project Analysis" description="Compare original and final specifications for an existing IPAC project." features={["Original specifications", "Final specifications", "Production deviations"]} action="Browse Projects" to="/analytics/cost-comparison/projects" icon={Database} tone="project" />
			</div>
			<p className="mt-6 text-sm text-app-text-muted">Excel alone provides planned values. Actual comparison requires linked, confirmed production records.</p>
		</>
	);
}
