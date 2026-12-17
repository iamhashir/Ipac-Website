import { useComparisonScope } from "../hooks/useComparisonScope";
import type { SelectedSource } from "../types";
import { ComparisonControlPanel } from "./ComparisonControlPanel";
import { ComparisonResults } from "./ComparisonResults";

export function ComparisonWorkspace({ source }: { source: SelectedSource }) {
	const project = source.kind === "project" ? source.project : undefined;
	const scope = useComparisonScope(project?.id);
	const { boxId, dimensions } = scope;
	const status = !project
		? "Analysis is not available yet."
		: !boxId
			? "Select a package and box to compare."
			: dimensions.isError
				? "Unable to load dimensions."
				: "Loading dimensions…";

	return (
		<div className="mt-5 flex min-w-0 flex-col gap-3 @3xl:flex-row">
			<ComparisonControlPanel projectName={project?.name} scope={scope} />
			<ComparisonResults
				dimensions={boxId && !dimensions.isError ? dimensions.data : undefined}
				status={status}
				onRetry={
					boxId && dimensions.isError ? () => void dimensions.refetch() : undefined
				}
			/>
		</div>
	);
}
