import { Link } from "@tanstack/react-router";
import { ArrowLeft, Database, FileSpreadsheet } from "lucide-react";
import { AnalyticsBreadcrumb } from "../../components/AnalyticsBreadcrumb";

export function SourcePageShell({ source }: { source: "excel" | "project" }) {
	const isExcel = source === "excel";
	const Icon = isExcel ? FileSpreadsheet : Database;
	const title = isExcel ? "Upload Excel" : "Select Project";
	return (
		<>
			<AnalyticsBreadcrumb current={title} />
			<h1 className="text-3xl font-bold tracking-tight text-app-text-strong">{title}</h1>
			<p className="mt-3 text-app-text-muted">{isExcel ? "Import a quotation workbook for planned analysis." : "Choose an existing project for original and final analysis."}</p>
			<section className="mt-8 rounded-2xl border border-dashed border-app-border bg-app-surface px-6 py-12 text-center">
				<Icon className="mx-auto mb-4 size-9 text-app-text-muted" aria-hidden="true" />
				<h2 className="text-lg font-semibold text-app-text-strong">{isExcel ? "Workbook import" : "Project selection"}</h2>
				<p className="mx-auto mt-2 max-w-md text-sm leading-6 text-app-text-muted">{isExcel ? "Workbook validation and parsing will be enabled during data integration." : "The project browser will be connected during data integration."} No data is loaded or changed on this screen yet.</p>
				<Link to="/analytics/cost-comparison" className="mt-6 inline-flex items-center gap-2 rounded-lg border border-app-border px-4 py-2 text-sm font-medium text-app-text-strong hover:bg-app-surface-muted focus-visible:outline-2 focus-visible:outline-primary-500"><ArrowLeft className="size-4" aria-hidden="true" /> Back to sources</Link>
			</section>
		</>
	);
}
