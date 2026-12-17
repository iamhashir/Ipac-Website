import { ChevronDown, Eye, EyeOff, GripVertical } from "lucide-react";
import { Reorder, useDragControls, useReducedMotion } from "motion/react";
import { useId, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { getComparisonStages, type StagePreference } from "../config/comparisonStages";
import type { useComparisonStages } from "../hooks/useComparisonStages";

type Preferences = ReturnType<typeof useComparisonStages>;

const controlClass = "flex size-7 shrink-0 items-center justify-center rounded-md text-app-text-muted hover:bg-app-surface-muted focus-visible:outline-2 focus-visible:outline-primary-500 disabled:opacity-40";

function moveItem<T extends string>(ids: T[], id: T, direction: -1 | 1, onReorder: (ids: T[]) => void) {
	const index = ids.indexOf(id);
	const next = index + direction;
	if (index < 0 || next < 0 || next >= ids.length) return;
	const ordered = [...ids];
	[ordered[index], ordered[next]] = [ordered[next], ordered[index]];
	onReorder(ordered);
}

function SortableItem({
	id, label, orderKey, onMove, children, details, nested = false,
}: {
	id: string;
	label: string;
	orderKey: string;
	onMove: (direction: -1 | 1) => void;
	children: ReactNode;
	details?: ReactNode;
	nested?: boolean;
}) {
	const drag = useDragControls();
	const reducedMotion = useReducedMotion();
	return (
		<Reorder.Item
			value={id}
			layout="position"
			layoutDependency={orderKey}
			dragListener={false}
			dragControls={drag}
			transition={reducedMotion ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 35 }}
			className={cn("relative min-w-0 rounded-lg border border-app-border-muted bg-app-surface", nested && "bg-app-surface-muted")}
		>
			<div className="flex min-w-0 items-center gap-0.5 py-1 pr-1">
				<button
					type="button"
					aria-label={`Reorder ${label}`}
					aria-keyshortcuts="ArrowUp ArrowDown"
					title="Drag to reorder or use Up/Down arrow keys"
					className={cn(controlClass, "touch-none cursor-grab active:cursor-grabbing")}
					onPointerDown={(event) => { event.stopPropagation(); drag.start(event); }}
					onKeyDown={(event) => {
						if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
						event.preventDefault();
						onMove(event.key === "ArrowUp" ? -1 : 1);
					}}
				>
					<GripVertical className="size-4" aria-hidden="true" />
				</button>
				{children}
			</div>
			{details}
		</Reorder.Item>
	);
}

function VisibilityButton({ label, visible, available = true, onToggle }: {
	label: string;
	visible: boolean;
	available?: boolean;
	onToggle: () => void;
}) {
	const Icon = visible ? Eye : EyeOff;
	return (
		<button
			type="button"
			aria-label={`${available ? (visible ? "Hide" : "Show") : "Unavailable:"} ${label}`}
			title={available ? (visible ? "Hide section" : "Show section") : "Not integrated yet"}
			aria-pressed={visible}
			disabled={!available}
			onClick={onToggle}
			className={cn(controlClass, visible && "text-primary-700 dark:text-primary-300")}
		>
			<Icon className="size-4" aria-hidden="true" />
		</button>
	);
}

function StageItem({ stage, preferences }: { stage: StagePreference; preferences: Preferences }) {
	const { id, visible, expanded, sections } = stage;
	const definition = getComparisonStages(preferences.level)[id];
	const detailsId = useId();
	const sectionIds = sections.map((section) => section.id);
	const stageIds = preferences.stages.map((item) => item.id);
	return (
		<SortableItem
			id={id}
			label={definition.label}
			orderKey={stageIds.join("|")}
			onMove={(direction) => moveItem(stageIds, id, direction, preferences.reorder)}
			details={sections.length > 0 && (
				<div
					id={detailsId}
					aria-hidden={!expanded}
					inert={!expanded}
					className={cn(
						"grid transition-[grid-template-rows,opacity] duration-200 ease-out motion-reduce:transition-none",
						expanded ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
					)}
				>
					<div className="min-h-0 overflow-hidden">
						<div className="border-t border-app-border-muted px-2 pb-2 pt-2">
							<Reorder.Group
								as="ul"
								aria-label={`${definition.label} subsections`}
								axis="y"
								values={sectionIds}
								onReorder={(ids) => preferences.reorderSections(id, ids)}
								className="space-y-1.5"
							>
								{sections.map((section) => {
									const label = definition.sections.find((item) => item.id === section.id)?.label ?? section.id;
									return (
										<SortableItem
											key={section.id}
											id={section.id}
											label={label}
											orderKey={sectionIds.join("|")}
											nested
											onMove={(direction) => moveItem(sectionIds, section.id, direction, (ids) => preferences.reorderSections(id, ids))}
										>
											<span className={cn("min-w-0 flex-1 break-words text-xs", visible && section.visible ? "text-app-text-strong" : "text-app-text-muted")}>{label}</span>
											<VisibilityButton label={label} visible={section.visible} onToggle={() => preferences.toggleSection(id, section.id)} />
										</SortableItem>
									);
								})}
							</Reorder.Group>
						</div>
					</div>
				</div>
			)}
		>
			{sections.length > 0 && (
				<button type="button" aria-label={`${expanded ? "Collapse" : "Expand"} ${definition.label}`} aria-expanded={expanded} aria-controls={detailsId} className={controlClass} onClick={() => preferences.toggleExpanded(id)}>
					<ChevronDown className={cn("size-4 transition-transform duration-200 ease-out motion-reduce:transition-none", !expanded && "-rotate-90")} aria-hidden="true" />
				</button>
			)}
			<span className={cn("min-w-0 flex-1 break-words text-xs font-medium", definition.available && visible ? "text-app-text-strong" : "text-app-text-muted")}>{definition.label}</span>
			<VisibilityButton label={definition.label} visible={definition.available && visible} available={definition.available} onToggle={() => preferences.toggleStage(id)} />
		</SortableItem>
	);
}

export function ComparisonStageControls({ preferences }: { preferences: Preferences }) {
	return (
		<section aria-label="Comparison stages" className="space-y-2 py-4">
			<div className="flex items-center justify-between gap-2">
				<h3 className="font-semibold text-app-text-strong">Stages</h3>
				<button type="button" aria-label="Reset stage arrangement" onClick={preferences.reset} className="rounded px-1 py-1 text-xs font-medium text-primary-700 hover:underline focus-visible:outline-2 focus-visible:outline-primary-500 dark:text-primary-300">Reset</button>
			</div>
			<Reorder.Group as="ul" aria-label="Stage order" axis="y" values={preferences.stages.map(({ id }) => id)} onReorder={preferences.reorder} className="space-y-1.5">
				{preferences.stages.map((stage) => <StageItem key={stage.id} stage={stage} preferences={preferences} />)}
			</Reorder.Group>
		</section>
	);
}
