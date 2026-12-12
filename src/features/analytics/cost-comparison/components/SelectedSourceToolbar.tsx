import { Database, FileSpreadsheet, RefreshCw } from "lucide-react";
import type { SelectedSource } from "../types";

export function SelectedSourceToolbar({ source, onChange }: { source: SelectedSource; onChange: () => void }) {
	const Icon = source.kind === "excel" ? FileSpreadsheet : Database;
	const title = source.kind === "excel" ? source.file.name : source.project.name;
	const meta = source.kind === "excel"
		? `${(source.file.size / 1024).toFixed(1)} KB`
		: [source.project.reference, source.project.clientName, source.project.status?.replace(/_/g, " ")].filter(Boolean).join(" · ");
	return (
		<div className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-xl border border-app-border bg-app-surface p-3 @lg:grid-cols-[auto_minmax(0,1fr)_auto] @lg:p-4">
			<span className={source.kind === "excel" ? "shrink-0 rounded-lg bg-success-100 p-3 text-success-700 dark:bg-success-950 dark:text-success-300" : "shrink-0 rounded-lg bg-primary-100 p-3 text-primary-700 dark:bg-primary-950 dark:text-primary-300"}><Icon className="size-5" aria-hidden="true" /></span>
			<div className="min-w-0 flex-1">
				<p className="[overflow-wrap:anywhere] font-semibold text-app-text-strong">{title}</p>
				{meta && <p className="mt-1 text-xs text-app-text-muted [overflow-wrap:anywhere]">{meta}</p>}
			</div>
			<button type="button" onClick={onChange} className="col-span-2 inline-flex min-h-11 items-center justify-center gap-2 @lg:col-span-1 rounded-lg border border-app-border px-3 text-sm font-semibold text-primary-700 hover:bg-app-surface-muted focus-visible:outline-2 focus-visible:outline-primary-500 dark:text-primary-300"><RefreshCw className="size-4" aria-hidden="true" /> Change source</button>
		</div>
	);
}
