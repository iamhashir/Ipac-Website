import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { LayoutGroup, motion, useReducedMotion } from "motion/react";
import { useId, useState } from "react";
import { cn } from "@/lib/cn";
import type { useComparisonScope } from "../hooks/useComparisonScope";
import type { useComparisonStages } from "../hooks/useComparisonStages";
import type { ComparisonLevel } from "../types";
import { ComparisonStageControls } from "./ComparisonStageControls";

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

const levels = [
	{ id: "package", label: "Package" },
	{ id: "box", label: "Box" },
] as const;

function ScopeSwitcher({ value, onChange }: {
	value: ComparisonLevel;
	onChange: (level: ComparisonLevel) => void;
}) {
	const groupId = useId();
	const reducedMotion = useReducedMotion();
	return (
		<LayoutGroup id={groupId}>
			<div
				role="group"
				aria-label="Comparison level"
				className="grid grid-cols-2 gap-1 rounded-lg border border-app-border bg-app-input p-1"
			>
				{levels.map(({ id, label }) => {
					const active = value === id;
					return (
						<button
							key={id}
							type="button"
							aria-pressed={active}
							onClick={() => onChange(id)}
							className={cn(
								"relative isolate min-h-9 min-w-0 rounded-md px-1.5 text-center text-xs font-semibold focus-visible:outline-2 focus-visible:outline-primary-500 motion-safe:transition-colors",
								active ? "text-primary-800 dark:text-primary-100" : "text-app-text-muted hover:text-app-text-strong",
							)}
						>
							{active && (
								<motion.span
									aria-hidden="true"
									layoutId={reducedMotion ? undefined : "scope-surface"}
									initial={false}
									transition={reducedMotion ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 36 }}
									className="pointer-events-none absolute inset-0 -z-10 rounded-md border border-primary-200/90 bg-primary-50 shadow-sm dark:border-primary-800 dark:bg-primary-950"
								/>
							)}
							{label}
						</button>
					);
				})}
			</div>
		</LayoutGroup>
	);
}

export function ComparisonControlPanel({
	projectName,
	scope,
	stagePreferences,
}: {
	projectName: string | undefined;
	scope: ReturnType<typeof useComparisonScope>;
	stagePreferences: ReturnType<typeof useComparisonStages>;
}) {
	const [collapsed, setCollapsed] = useState(false);
	const controlsId = useId();
	const ToggleIcon = collapsed ? PanelLeftOpen : PanelLeftClose;
	const { level, setLevel, packages, packageId, selectPackage, boxes, boxId, selectBox, hasNoBoxes } = scope;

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
						<LoadError label="packages" onRetry={() => void packages.refetch()} />
					)}
					{projectName && <ScopeSwitcher value={level} onChange={setLevel} />}
					{level === "box" && (
						<>
							<label className="block space-y-1">
								<span className="text-xs text-app-text-muted">Box</span>
								<select
									className={selectClass}
									value={boxId}
									onChange={(event) => selectBox(event.target.value)}
									disabled={!packageId || boxes.isPending || boxes.isError || hasNoBoxes}
								>
									<option value="">
										{!packageId
											? "Select a package first"
											: boxes.isPending
												? "Loading boxes…"
												: hasNoBoxes
													? "No physical boxes"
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
							{packageId && boxes.isError && (
								<LoadError label="boxes" onRetry={() => void boxes.refetch()} />
							)}
							{(boxId || (packageId && hasNoBoxes)) && (
								<p className="text-xs text-app-text-muted">
									{hasNoBoxes
										? "No physical boxes yet. Showing dimensions and weights from the package template."
										: "Dimensions and weights are shared by all boxes in this package."}
								</p>
							)}
						</>
					)}
				</section>
				<ComparisonStageControls key={level} preferences={stagePreferences} />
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
