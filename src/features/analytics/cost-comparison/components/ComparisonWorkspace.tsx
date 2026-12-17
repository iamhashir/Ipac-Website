import { useComparisonScope } from "../hooks/useComparisonScope";
import { useComparisonStages } from "../hooks/useComparisonStages";
import type { SelectedSource } from "../types";
import { ComparisonControlPanel } from "./ComparisonControlPanel";
import { ComparisonResults } from "./ComparisonResults";

export function ComparisonWorkspace({ source }: { source: SelectedSource }) {
	const project = source.kind === "project" ? source.project : undefined;
	const scope = useComparisonScope(project?.id);
	const { level, packageId, specifications } = scope;
	const stagePreferences = useComparisonStages(level);
	const showPackage = level === "package" && !!packageId;
	const status = !project
		? "Analysis is not available yet."
		: level === "project"
			? "Project-level comparison is not available yet."
			: !packageId
				? "Select a package to compare."
				: specifications.isError
					? "Unable to load specifications."
					: "Loading specifications…";

	return (
		<div className="mt-5 flex min-w-0 flex-col gap-3 @3xl:flex-row">
			<ComparisonControlPanel projectName={project?.name} scope={scope} stagePreferences={stagePreferences} />
			<ComparisonResults
				visibleStages={stagePreferences.visibleStages}
				hasAvailableStages={stagePreferences.hasAvailableStages}
				specifications={showPackage && !specifications.isError ? specifications.data : undefined}
				status={status}
				onRetry={
					showPackage && specifications.isError ? () => void specifications.refetch() : undefined
				}
			/>
		</div>
	);
}
