import { Check, Database, FileSpreadsheet } from "lucide-react";
import { LayoutGroup, motion, useReducedMotion } from "motion/react";
import { useId } from "react";
import { cn } from "@/lib/cn";
import type { SourceMode } from "../types";

const sources = [
	{ id: "excel", title: "Excel Workbook", icon: FileSpreadsheet },
	{ id: "project", title: "Existing Database", icon: Database },
] as const;

export function SourceSwitcher({
	value,
	onChange,
}: {
	value: SourceMode;
	onChange: (value: SourceMode) => void;
}) {
	const reduceMotion = useReducedMotion();
	const groupId = useId();

	return (
		<LayoutGroup id={groupId}>
			<div
				role="group"
				aria-label="Analysis source"
				className="grid min-w-0 grid-cols-2 gap-1.5 rounded-2xl border border-app-border bg-app-surface-muted p-1.5 @lg:gap-2 @lg:p-2"
			>
				{sources.map(({ id, title, icon: Icon }) => {
					const active = id === value;
					return (
						<button
							key={id}
							type="button"
							aria-pressed={active}
							onClick={() => onChange(id)}
							className={cn(
								"relative isolate flex min-w-0 min-h-28 flex-col items-center justify-center gap-2.5 rounded-xl px-2 py-4 text-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500 motion-safe:transition-colors @lg:min-h-24 @lg:flex-row @lg:justify-start @lg:gap-4 @lg:px-5 @lg:text-left",
								active
									? "text-primary-800 dark:text-primary-100"
									: "text-app-text-muted hover:bg-app-surface/75 hover:text-app-text-strong",
							)}
						>
							{active && (
								<motion.span
									layoutId={reduceMotion ? undefined : "active-surface"}
									initial={false}
									transition={reduceMotion ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 36 }}
									aria-hidden="true"
									className="pointer-events-none absolute inset-0 -z-10 rounded-xl border border-primary-200/90 bg-primary-50 shadow-sm dark:border-primary-800 dark:bg-primary-950"
								/>
							)}
							<span className={cn(
								"flex size-10 shrink-0 items-center justify-center rounded-xl @lg:size-12 motion-safe:transition-colors",
								active
									? "bg-primary-600 text-white shadow-sm"
									: "border border-app-border bg-app-surface",
							)}>
								<Icon
									aria-hidden="true"
									strokeWidth={1.8}
									className={cn("size-5 @lg:size-6", id === "excel" && !active && "text-success-700 dark:text-success-300")}
								/>
							</span>
							<span className="min-w-0 text-sm font-semibold leading-snug [overflow-wrap:anywhere] @lg:flex-1 @lg:text-base">
								{title}
							</span>
							{active && (
								<Check
									aria-hidden="true"
									strokeWidth={2.5}
									className="absolute right-2 top-2 size-3.5 shrink-0 text-primary-700 dark:text-primary-300 @lg:static @lg:size-4"
								/>
							)}
						</button>
					);
				})}
			</div>
		</LayoutGroup>
	);
}
