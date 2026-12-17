import type { ComparisonLevel } from "../types";

/** Package-level registry for stage controls and comparison rendering. */
export const comparisonStages = {
	packaging: {
		label: "Packaging Specifications",
		available: true,
		sections: [
			{ id: "general", label: "General" },
			{ id: "sei-classification", label: "SEI classification" },
			{ id: "internal-dimensions", label: "Internal dimensions" },
			{ id: "external-dimensions", label: "External dimensions" },
			{ id: "weight", label: "Weight" },
		],
	},
	manufacturing: { label: "Manufacturing", available: false, sections: [] },
	materials: { label: "Raw Materials", available: false, sections: [] },
	manpower: { label: "Manpower", available: false, sections: [] },
	costing: { label: "Costing", available: false, sections: [] },
} as const satisfies Record<string, {
	label: string;
	available: boolean;
	sections: readonly { id: string; label: string }[];
}>;

export type ComparisonStageId = keyof typeof comparisonStages;
export type PackagingSectionId = (typeof comparisonStages)["packaging"]["sections"][number]["id"];
/** Project totals are integrated independently; never expose per-box sections here. */
const projectStages = {
	packaging: { label: comparisonStages.packaging.label, available: false, sections: [] },
	manufacturing: { label: comparisonStages.manufacturing.label, available: false, sections: [] },
	materials: { label: comparisonStages.materials.label, available: false, sections: [] },
	manpower: { label: comparisonStages.manpower.label, available: false, sections: [] },
	costing: { label: comparisonStages.costing.label, available: false, sections: [] },
} as const satisfies Record<ComparisonStageId, { label: string; available: boolean; sections: readonly { id: string; label: string }[] }>;

export type ComparisonSectionId = PackagingSectionId | (typeof projectStages)[ComparisonStageId]["sections"][number]["id"];

export function getComparisonStages(level: ComparisonLevel): Record<ComparisonStageId, {
	label: string;
	available: boolean;
	sections: readonly { id: ComparisonSectionId; label: string }[];
}> {
	return level === "project" ? projectStages : comparisonStages;
}

export type SectionPreference = { id: ComparisonSectionId; visible: boolean };
export type StagePreference = {
	id: ComparisonStageId;
	visible: boolean;
	expanded: boolean;
	sections: SectionPreference[];
};

export const STAGE_PREFERENCE_KEY = "ipac-cost-comparison-stages";

export const PROJECT_STAGE_PREFERENCE_KEY = "ipac-cost-comparison-project-stages";

export function stagePreferenceKey(level: ComparisonLevel) {
	return level === "package" ? STAGE_PREFERENCE_KEY : PROJECT_STAGE_PREFERENCE_KEY;
}

export function defaultStages(level: ComparisonLevel = "package"): StagePreference[] {
	const definitions = getComparisonStages(level);
	return (Object.keys(definitions) as ComparisonStageId[]).map((id) => ({
		id,
		visible: definitions[id].available,
		expanded: definitions[id].sections.length > 0,
		sections: definitions[id].sections.map((section) => ({ id: section.id, visible: true })),
	}));
}

function record(value: unknown): Record<string, unknown> | undefined {
	return typeof value === "object" && value !== null && !Array.isArray(value)
		? value as Record<string, unknown> : undefined;
}

/** Drop unknown/duplicate IDs and append newly registered entries. */
function restoreOrder<T extends { id: string }>(
	defaults: T[],
	saved: unknown,
	restore: (item: T, stored: Record<string, unknown>) => T,
): T[] {
	if (!Array.isArray(saved)) return defaults;
	const restored: T[] = [];
	const seen = new Set<string>();
	for (const entry of saved) {
		const stored = record(entry);
		const item = defaults.find(({ id }) => id === stored?.id);
		if (!stored || !item || seen.has(item.id)) continue;
		seen.add(item.id);
		restored.push(restore(item, stored));
	}
	return [...restored, ...defaults.filter(({ id }) => !seen.has(id))];
}

export function restoreStages(saved: unknown, level: ComparisonLevel = "package"): StagePreference[] {
	return restoreOrder(defaultStages(level), saved, (stage, stored) => ({
		...stage,
		visible: typeof stored.visible === "boolean" ? stored.visible : stage.visible,
		expanded: typeof stored.expanded === "boolean" ? stored.expanded : stage.expanded,
		sections: restoreOrder(stage.sections, stored.sections, (section, savedSection) => ({
			...section,
			visible: typeof savedSection.visible === "boolean" ? savedSection.visible : section.visible,
		})),
	}));
}

export function reorderItems<T extends { id: string }>(items: T[], ids: readonly string[]): T[] {
	return restoreOrder(items, ids.map((id) => ({ id })), (item) => item);
}
