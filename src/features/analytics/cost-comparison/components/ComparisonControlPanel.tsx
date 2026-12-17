import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { useId, useState } from "react";
import { cn } from "@/lib/cn";
import type { useComparisonScope } from "../hooks/useComparisonScope";

const stages = [
	"Packaging Specifications",
	"Manufacturing",
	"Raw Materials",
	"Manpower",
	"Costing",
];
const selectClass =
	"min-h-10 w-full min-w-0 rounded-md border border-app-border bg-app-input px-2 text-sm text-app-text-strong focus-visible:outline-2 focus-visible:outline-primary-500 disabled:opacity-50";

function LoadError({ label, onRetry }: { label: string; onRetry: () => void }) {
	return (
		<p role="alert" className="text-xs text-app-text-muted">
			Unable to load {label}.{" "}
			<button
				type="button"
				onClick={onRetry}
				className="font-medium text-primary-700 underline dark:text-primary-300"
			>
				Retry
			</button>
		</p>
	);
}

export function ComparisonControlPanel({
	projectName,
	scope,
}: {
	projectName: string | undefined;
	scope: ReturnType<typeof useComparisonScope>;
}) {
	const [collapsed, setCollapsed] = useState(false);
	const controlsId = useId();
	const ToggleIcon = collapsed ? PanelLeftOpen : PanelLeftClose;
	const { packages, boxes, packageId, boxId, selectPackage, selectBox } = scope;

	return (
		<aside
			aria-label="Comparison control panel"
			className={cn(
				"w-full shrink-0 self-start overflow-hidden rounded-xl border border-app-border bg-app-surface motion-safe:transition-[width] motion-safe:duration-200",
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
				className="divide-y divide-app-border border-t border-app-border px-3 text-sm"
			>
				<section className="space-y-3 py-4">
					<h3 className="font-semibold text-app-text-strong">Scope</h3>
					<div>
						<p className="mb-1 text-xs text-app-text-muted">Order / Project</p>
						<p className="break-words font-medium text-app-text-strong">
							{projectName ?? "—"}
						</p>
					</div>
					<label className="block space-y-1">
						<span className="text-xs text-app-text-muted">Package</span>
						<select
							className={selectClass}
							value={packageId}
							onChange={(event) => selectPackage(event.target.value)}
							disabled={!projectName || packages.isPending || packages.isError}
						>
							<option value="">
								{!projectName
									? "Select a project first"
									: packages.isPending
										? "Loading packages…"
										: packages.isSuccess && !packages.data.length
											? "No packages"
											: "Select a package"}
							</option>
							{packages.data?.map((pkg) => (
								<option key={pkg.id} value={pkg.id}>
									Package {pkg.package_number}
									{pkg.description ? ` · ${pkg.description}` : ""}
								</option>
							))}
						</select>
					</label>
					{projectName && packages.isError && (
						<LoadError
							label="packages"
							onRetry={() => void packages.refetch()}
						/>
					)}
					<label className="block space-y-1">
						<span className="text-xs text-app-text-muted">Box</span>
						<select
							className={selectClass}
							value={boxId}
							onChange={(event) => selectBox(event.target.value)}
							disabled={!packageId || boxes.isPending || boxes.isError}
						>
							<option value="">
								{!packageId
									? "Select a package first"
									: boxes.isPending
										? "Loading boxes…"
										: boxes.isSuccess && !boxes.data.length
											? "No boxes"
											: "Select a box"}
							</option>
							{boxes.data?.map((box) => (
								<option key={box.id} value={box.id}>
									Box {box.instance_number}
									{box.ipac_reference ? ` · ${box.ipac_reference}` : ""}
								</option>
							))}
						</select>
					</label>
					{boxId && (
						<p className="text-xs text-app-text-muted">
							Dimensions and weights are shared by all boxes in this package.
						</p>
					)}
					{packageId && boxes.isError && (
						<LoadError label="boxes" onRetry={() => void boxes.refetch()} />
					)}
				</section>
				<section className="space-y-2 py-4">
					<h3 className="font-semibold text-app-text-strong">Stages</h3>
					{stages.map((stage, index) => (
						<label
							key={stage}
							className={cn(
								"flex items-start gap-2",
								index === 0
									? "text-app-text-strong"
									: "text-app-text-muted opacity-60",
							)}
						>
							<input
								type="checkbox"
								checked={index === 0}
								disabled
								readOnly
								className="mt-0.5 size-4 shrink-0 accent-primary-600"
							/>
							<span>{stage}</span>
						</label>
					))}
				</section>
				<section className="space-y-2 py-4">
					<h3 className="font-semibold text-app-text-strong">Filters</h3>
					<select
						aria-label="Analysis filters"
						className={selectClass}
						disabled
					>
						<option>All parameters</option>
					</select>
				</section>
				<section className="space-y-2 py-4">
					<h3 className="font-semibold text-app-text-strong">View options</h3>
					{["Highlight deviations", "Hide unchanged values"].map((label) => (
						<label
							key={label}
							className="flex items-center gap-2 text-app-text-muted opacity-60"
						>
							<input
								type="checkbox"
								disabled
								className="size-4 shrink-0 accent-primary-600"
							/>
							{label}
						</label>
					))}
				</section>
			</div>
		</aside>
	);
}
