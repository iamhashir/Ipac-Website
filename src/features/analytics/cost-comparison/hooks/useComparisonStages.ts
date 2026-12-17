import { useEffect, useState } from "react";
import {
	comparisonStages,
	defaultStages,
	reorderItems,
	restoreStages,
	STAGE_PREFERENCE_KEY,
	type ComparisonStageId,
	type ComparisonSectionId,
	type StagePreference,
} from "../config/comparisonStages";

export function useComparisonStages() {
	const [stages, setStages] = useState(defaultStages);
	const [hydrated, setHydrated] = useState(false);

	useEffect(() => {
		try {
			const saved = window.localStorage.getItem(STAGE_PREFERENCE_KEY);
			if (saved) setStages(restoreStages(JSON.parse(saved)));
		} catch {
			// Storage restrictions or invalid preferences must not block comparison.
		}
		setHydrated(true);
	}, []);

	useEffect(() => {
		if (!hydrated) return;
		try {
			window.localStorage.setItem(STAGE_PREFERENCE_KEY, JSON.stringify(stages));
		} catch {
			// In-memory preferences still work.
		}
	}, [stages, hydrated]);

	function updateStage(id: ComparisonStageId, update: (stage: StagePreference) => StagePreference) {
		setStages((current) => current.map((stage) => stage.id === id ? update(stage) : stage));
	}

	return {
		stages,
		reorder: (ids: ComparisonStageId[]) => setStages((current) => reorderItems(current, ids)),
		toggleStage: (id: ComparisonStageId) => {
			if (comparisonStages[id].available) updateStage(id, (stage) => ({ ...stage, visible: !stage.visible }));
		},
		toggleExpanded: (id: ComparisonStageId) => {
			updateStage(id, (stage) => ({ ...stage, expanded: !stage.expanded }));
		},
		reorderSections: (id: ComparisonStageId, ids: ComparisonSectionId[]) => {
			updateStage(id, (stage) => ({ ...stage, sections: reorderItems(stage.sections, ids) }));
		},
		toggleSection: (id: ComparisonStageId, sectionId: ComparisonSectionId) => {
			if (!comparisonStages[id].available) return;
			updateStage(id, (stage) => ({
				...stage,
				sections: stage.sections.map((section) => section.id === sectionId ? { ...section, visible: !section.visible } : section),
			}));
		},
		reset: () => setStages(defaultStages()),
		visibleStages: stages
			.filter(({ id, visible }) => visible && comparisonStages[id].available)
			.map((stage) => ({ ...stage, sections: stage.sections.filter(({ visible }) => visible) }))
			.filter(({ sections }) => sections.length > 0),
	};
}
