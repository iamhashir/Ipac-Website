import { useComparisonScope } from "../hooks/useComparisonScope";
import { useComparisonStages } from "../hooks/useComparisonStages";
import type { SelectedSource } from "../types";
import { ComparisonControlPanel } from "./ComparisonControlPanel";
import { ComparisonResults } from "./ComparisonResults";

export function ComparisonWorkspace({ source }: { source: SelectedSource }) {
	const project = source.kind === "project" ? source.project : undefined;
	const scope = useComparisonScope(project?.id);
	const { level, packageId, boxId, boxes, hasNoBoxes, specifications } = scope;
	const stagePreferences = useComparisonStages(level);
	const showBox = level === "box";
	const boxReady = !showBox || (boxes.isSuccess && (!!boxId || hasNoBoxes));
	const ready = !!project && !!packageId && boxReady;
	const status = !project
		? "Analysis is not available yet."
		: !packageId
			? "Select a package to compare."
			: showBox && boxes.isError
				? "Unable to load boxes."
				: showBox && boxes.isPending
					? "Loading boxes…"
					: !boxReady
						? "Select a box to compare."
						: specifications.isError
							? "Unable to load specifications."
							: "Loading specifications…";
	const onRetry = showBox && packageId && boxes.isError
		? () => void boxes.refetch()
		: ready && specifications.isError
			? () => void specifications.refetch()
			: undefined;

	return (
		<div className="mt-5 flex min-w-0 flex-col gap-3 @3xl:flex-row">
			<ComparisonControlPanel projectName={project?.name} scope={scope} stagePreferences={stagePreferences} />
			<ComparisonResults
				visibleStages={stagePreferences.visibleStages}
				hasAvailableStages={stagePreferences.hasAvailableStages}
				specifications={ready && !specifications.isError ? specifications.data : undefined}
				status={status}
				onRetry={onRetry}
			/>
		</div>
	);
}
