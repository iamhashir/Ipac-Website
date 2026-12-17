import { useEffect, useState } from "react";
import {
	defaultStages,
	getComparisonStages,
	reorderItems,
	restoreStages,
	stagePreferenceKey,
	type ComparisonStageId,
	type ComparisonSectionId,
	type StagePreference,
} from "../config/comparisonStages";
import type { ComparisonLevel } from "../types";

const levels = ["package", "box"] as const;
type LevelPreferences = Record<ComparisonLevel, StagePreference[]>;

function defaultPreferences(): LevelPreferences {
	return { package: defaultStages("package"), box: defaultStages("box") };
}

export function useComparisonStages(level: ComparisonLevel) {
	const [preferences, setPreferences] = useState(defaultPreferences);
	const [hydrated, setHydrated] = useState(false);
	const stages = preferences[level];
	const definitions = getComparisonStages(level);

	useEffect(() => {
		const restored = defaultPreferences();
		for (const scope of levels) {
			try {
				// The former package layout included box sections. Restore those
				// preferences into the new box scope only until it has its own key.
				const saved = window.localStorage.getItem(stagePreferenceKey(scope))
					?? (scope === "box" ? window.localStorage.getItem(stagePreferenceKey("package")) : null);
				if (saved) restored[scope] = restoreStages(JSON.parse(saved), scope);
			} catch {
				// Invalid or inaccessible preferences for one scope must not affect the other.
			}
		}
		setPreferences(restored);
		setHydrated(true);
	}, []);

	useEffect(() => {
		if (!hydrated) return;
		for (const scope of levels) {
			try {
				window.localStorage.setItem(stagePreferenceKey(scope), JSON.stringify(preferences[scope]));
			} catch {
				// In-memory preferences still work.
			}
		}
	}, [preferences, hydrated]);

	function updateStages(update: (current: StagePreference[]) => StagePreference[]) {
		setPreferences((current) => ({ ...current, [level]: update(current[level]) }));
	}

	function updateStage(id: ComparisonStageId, update: (stage: StagePreference) => StagePreference) {
		updateStages((current) => current.map((stage) => stage.id === id ? update(stage) : stage));
	}

	return {
		level,
		stages,
		hasAvailableStages: Object.values(definitions).some((stage) => stage.available),
		reorder: (ids: ComparisonStageId[]) => updateStages((current) => reorderItems(current, ids)),
		toggleStage: (id: ComparisonStageId) => {
			if (definitions[id].available) updateStage(id, (stage) => ({ ...stage, visible: !stage.visible }));
		},
		toggleExpanded: (id: ComparisonStageId) => {
			updateStage(id, (stage) => ({ ...stage, expanded: !stage.expanded }));
		},
		reorderSections: (id: ComparisonStageId, ids: ComparisonSectionId[]) => {
			updateStage(id, (stage) => ({ ...stage, sections: reorderItems(stage.sections, ids) }));
		},
		toggleSection: (id: ComparisonStageId, sectionId: ComparisonSectionId) => {
			if (!definitions[id].available) return;
			updateStage(id, (stage) => ({
				...stage,
				sections: stage.sections.map((section) => section.id === sectionId ? { ...section, visible: !section.visible } : section),
			}));
		},
		reset: () => updateStages(() => defaultStages(level)),
		visibleStages: stages
			.filter(({ id, visible }) => visible && definitions[id].available)
			.map((stage) => ({ ...stage, sections: stage.sections.filter(({ visible }) => visible) }))
			.filter(({ sections }) => sections.length > 0),
	};
}
