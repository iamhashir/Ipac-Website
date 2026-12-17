import { useComparisonScope } from "../hooks/useComparisonScope";
import { useComparisonStages } from "../hooks/useComparisonStages";
import type { SelectedSource } from "../types";
import { ComparisonControlPanel } from "./ComparisonControlPanel";
import { ComparisonResults } from "./ComparisonResults";

export function ComparisonWorkspace({ source }: { source: SelectedSource }) {
	const project = source.kind === "project" ? source.project : undefined;
	const scope = useComparisonScope(project?.id);
	const stagePreferences = useComparisonStages();
	const { boxId, specifications } = scope;
	const status = !project
		? "Analysis is not available yet."
		: !boxId
			? "Select a package and box to compare."
			: specifications.isError
				? "Unable to load specifications."
				: "Loading specifications…";

	return (
		<div className="mt-5 flex min-w-0 flex-col gap-3 @3xl:flex-row">
			<ComparisonControlPanel projectName={project?.name} scope={scope} stagePreferences={stagePreferences} />
			<ComparisonResults
				visibleStages={stagePreferences.visibleStages}
				specifications={boxId && !specifications.isError ? specifications.data : undefined}
				status={status}
				onRetry={
					boxId && specifications.isError ? () => void specifications.refetch() : undefined
				}
			/>
		</div>
	);
}
