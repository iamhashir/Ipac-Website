import { Database, FileSpreadsheet } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/cn";
import type { SourceMode } from "../types";

const sources = [
	{ id: "excel", title: "Excel Workbook", icon: FileSpreadsheet },
	{ id: "project", title: "Existing Database", icon: Database },
] as const;

export function SourceSwitcher({ value, onChange }: { value: SourceMode; onChange: (value: SourceMode) => void }) {
	const reduceMotion = useReducedMotion();
	return (
		<div role="group" aria-label="Analysis source" className="grid grid-cols-1 gap-2 rounded-2xl border border-app-border bg-app-surface-muted p-2 sm:grid-cols-2">
			{sources.map(({ id, title, icon: Icon }) => {
				const active = id === value;
				return (
					<button key={id} type="button" aria-pressed={active} onClick={() => onChange(id)}
						className={cn("relative isolate flex min-h-24 items-center gap-3 overflow-hidden rounded-xl border px-4 py-5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500 sm:gap-4 sm:px-5", active ? "border-primary-400 text-app-text-strong" : "border-transparent text-app-text-muted hover:bg-app-surface")}>
						{active && <motion.span layoutId="comparison-active-source" transition={reduceMotion ? { duration: 0 } : { type: "spring", stiffness: 430, damping: 38 }} className="absolute inset-0 -z-10 rounded-xl bg-app-surface shadow-sm" aria-hidden="true" />}
						<span className={cn("rounded-xl p-3", id === "excel" ? "bg-success-100 text-success-700 dark:bg-success-950 dark:text-success-300" : "bg-primary-100 text-primary-700 dark:bg-primary-950 dark:text-primary-300")}>
							<Icon className="size-6" aria-hidden="true" />
						</span>
						<span className="flex-1 text-base font-semibold sm:text-lg">{title}</span>
						<span aria-hidden="true" className={cn("flex size-5 shrink-0 items-center justify-center rounded-full border-2", active ? "border-primary-600 dark:border-primary-400" : "border-app-border")}>
							{active && <span className="size-2.5 rounded-full bg-primary-600 dark:bg-primary-400" />}
						</span>
						{active && <motion.span layoutId="comparison-source-line" className="absolute inset-x-4 bottom-0 h-1 rounded-t-full bg-primary-600 dark:bg-primary-400" transition={reduceMotion ? { duration: 0 } : { type: "spring", stiffness: 430, damping: 38 }} aria-hidden="true" />}
					</button>
				);
			})}
		</div>
	);
}
