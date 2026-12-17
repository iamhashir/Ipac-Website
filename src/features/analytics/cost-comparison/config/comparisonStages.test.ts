import { describe, expect, it } from "vitest";
import { defaultStages, reorderItems, restoreStages, stagePreferenceKey } from "./comparisonStages";

describe("comparison stage preferences", () => {
	it("keeps independent registries and storage keys for each comparison level", () => {
		const packageDefaults = defaultStages("package");
		const projectDefaults = defaultStages("project");
		expect(packageDefaults[0].sections).toHaveLength(5);
		expect(projectDefaults.every((stage) => !stage.visible && stage.sections.length === 0)).toBe(true);
		expect(stagePreferenceKey("package")).toBe("ipac-cost-comparison-stages");
		expect(stagePreferenceKey("project")).not.toBe(stagePreferenceKey("package"));
		const restored = restoreStages([{ id: "packaging", sections: [{ id: "weight", visible: true }] }], "project");
		expect(restored[0].sections).toEqual([]);
	});
	it("restores independent nested visibility and order", () => {
		const restored = restoreStages([
			{ id: "manufacturing", visible: false },
			{ id: "packaging", visible: false, expanded: false, sections: [
				{ id: "weight", visible: true },
				{ id: "external-dimensions", visible: false },
			]},
		]);
		expect(restored.map(({ id }) => id)).toEqual(["manufacturing", "packaging", "materials", "manpower", "costing"]);
		expect(restored[1]).toMatchObject({ visible: false, expanded: false });
		expect(restored[1].sections).toEqual([
			{ id: "weight", visible: true },
			{ id: "external-dimensions", visible: false },
			{ id: "general", visible: true },
			{ id: "sei-classification", visible: true },
			{ id: "internal-dimensions", visible: true },
		]);
	});

	it("discards invalid or duplicate IDs and restores new sections", () => {
		expect(restoreStages(null)).toEqual(defaultStages());
		const restored = restoreStages([
			null, { id: "unknown" }, { id: "packaging", sections: [
				{ id: "weight", visible: false },
				{ id: "weight", visible: true },
				{ id: "unknown" },
			]},
			{ id: "packaging", visible: false },
		]);
		expect(restored).toHaveLength(5);
		expect(restored[0].visible).toBe(true);
		expect(restored[0].sections.map(({ id, visible }) => [id, visible])).toEqual([
			["weight", false], ["general", true], ["sei-classification", true], ["internal-dimensions", true], ["external-dimensions", true],
		]);
		expect(reorderItems(restored, ["costing", "bad", "costing"]).map(({ id }) => id)).toEqual(["costing", "packaging", "manufacturing", "materials", "manpower"]);
	});
});
