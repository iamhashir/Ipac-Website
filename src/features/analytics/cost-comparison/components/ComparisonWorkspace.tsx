import {
	Database,
	FileSpreadsheet,
	PanelLeftClose,
	PanelLeftOpen,
} from "lucide-react";
import { useId, useState } from "react";
import { cn } from "@/lib/cn";

function ComparisonControlPanel() {
	const [collapsed, setCollapsed] = useState(false);
	const controlsId = useId();
	const ToggleIcon = collapsed ? PanelLeftOpen : PanelLeftClose;

	return (
		<aside
			aria-label="Comparison control panel"
			className={cn(
				"w-full shrink-0 overflow-hidden rounded-xl border border-app-border bg-app-surface motion-safe:transition-[width] motion-safe:duration-200",
				collapsed ? "@3xl:w-14" : "@3xl:w-56",
			)}
		>
			<button
				type="button"
				aria-label={
					collapsed ? "Expand control panel" : "Collapse control panel"
				}
				aria-expanded={!collapsed}
				aria-controls={controlsId}
				onClick={() => setCollapsed((value) => !value)}
				className={cn(
					"flex min-h-14 w-full items-center justify-between gap-2 px-3 text-sm font-semibold text-app-text-strong hover:bg-app-surface-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary-500",
					collapsed && "@3xl:justify-center",
				)}
			>
				<span className={cn("whitespace-nowrap", collapsed && "@3xl:hidden")}>
					Control panel
				</span>
				<ToggleIcon
					className="size-5 shrink-0 text-app-text-muted"
					aria-hidden="true"
				/>
			</button>
			<div
				id={controlsId}
				hidden={collapsed}
				className="border-t border-app-border px-3"
			>
				<div className="divide-y divide-app-border text-sm text-app-text-muted">
					{["Scope", "Stages", "View options"].map((label) => (
						<p key={label} className="py-4">
							{label}
						</p>
					))}
				</div>
			</div>
		</aside>
	);
}

function ComparisonColumn({ title }: { title: "Excel" | "Database" }) {
	const Icon = title === "Excel" ? FileSpreadsheet : Database;

	return (
		<section className="min-h-80 min-w-0 overflow-hidden rounded-xl border border-app-border bg-app-surface">
			<header className="flex min-h-14 items-center gap-2 border-b border-app-border bg-app-surface-muted px-3 @lg:px-4">
				<Icon
					aria-hidden="true"
					className={cn(
						"size-5 shrink-0",
						title === "Excel"
							? "text-success-700 dark:text-success-300"
							: "text-primary-700 dark:text-primary-300",
					)}
				/>
				<h2 className="font-semibold text-app-text-strong">{title}</h2>
			</header>
		</section>
	);
}

export function ComparisonWorkspace() {
	return (
		<div className="mt-5 space-y-3">
			<div className="flex min-w-0 flex-col gap-3 @3xl:flex-row">
				<ComparisonControlPanel />
				<div className="grid min-w-0 flex-1 grid-cols-1 gap-3 @sm:grid-cols-2">
					<ComparisonColumn title="Excel" />
					<ComparisonColumn title="Database" />
				</div>
			</div>
			<output className="block text-sm text-app-text-muted">
				Analysis is not available yet.
			</output>
		</div>
	);
}
