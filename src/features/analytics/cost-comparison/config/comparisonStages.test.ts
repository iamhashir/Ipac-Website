import { describe, expect, it } from "vitest";
import { defaultStages, reorderItems, restoreStages, stagePreferenceKey } from "./comparisonStages";

describe("comparison stage preferences", () => {
	it("keeps disjoint section registries and storage keys for each scope", () => {
		const packageDefaults = defaultStages("package");
		const boxDefaults = defaultStages("box");
		expect(packageDefaults[0].sections.map(({ id }) => id)).toEqual(["general", "sei-classification"]);
		expect(boxDefaults[0].sections.map(({ id }) => id)).toEqual(["internal-dimensions", "external-dimensions", "weight"]);
		expect(stagePreferenceKey("package")).toBe("ipac-cost-comparison-stages");
		expect(stagePreferenceKey("box")).not.toBe(stagePreferenceKey("package"));
		const restored = restoreStages([{ id: "packaging", sections: [{ id: "weight", visible: false }] }], "box");
		expect(restored[0].sections[0]).toEqual({ id: "weight", visible: false });
	});
	it("restores independent nested visibility and order", () => {
		const restored = restoreStages([
			{ id: "manufacturing", visible: false },
			{ id: "packaging", visible: false, expanded: false, sections: [
				{ id: "weight", visible: true },
				{ id: "external-dimensions", visible: false },
			]},
		], "box");
		expect(restored.map(({ id }) => id)).toEqual(["manufacturing", "packaging", "materials", "manpower", "costing"]);
		expect(restored[1]).toMatchObject({ visible: false, expanded: false });
		expect(restored[1].sections).toEqual([
			{ id: "weight", visible: true },
			{ id: "external-dimensions", visible: false },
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
		], "box");
		expect(restored).toHaveLength(5);
		expect(restored[0].visible).toBe(true);
		expect(restored[0].sections.map(({ id, visible }) => [id, visible])).toEqual([
			["weight", false], ["internal-dimensions", true], ["external-dimensions", true],
		]);
		expect(reorderItems(restored, ["costing", "bad", "costing"]).map(({ id }) => id)).toEqual(["costing", "packaging", "manufacturing", "materials", "manpower"]);
	});
});
