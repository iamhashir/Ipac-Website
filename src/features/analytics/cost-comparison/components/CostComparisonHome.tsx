import { RefreshCw } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import { AnalyticsBreadcrumb } from "../../components/AnalyticsBreadcrumb";
import type { ProjectBrowserState, SelectedSource, SourceMode } from "../types";
import { ComparisonWorkspace } from "./ComparisonWorkspace";
import { ExcelDropzone } from "./ExcelDropzone";
import { ProjectBrowser } from "./ProjectBrowser";
import { SelectedSourceToolbar } from "./SelectedSourceToolbar";
import { SourceSwitcher } from "./SourceSwitcher";

export function CostComparisonHome() {
	const [mode, setMode] = useState<SourceMode>("project");
	const [selected, setSelected] = useState<SelectedSource | null>(null);
	const [showSourceSwitcher, setShowSourceSwitcher] = useState(true);
	const [projectBrowser, setProjectBrowser] = useState<ProjectBrowserState>({
		search: "",
		client: "",
		page: 0,
	});
	const reduced = useReducedMotion();
	const transition = { duration: reduced ? 0 : 0.18 };

	function selectSource(source: SelectedSource) {
		setShowSourceSwitcher(false);
		setSelected(source);
	}

	function changeSource() {
		setSelected(null);
		setShowSourceSwitcher(true);
	}

	return (
		<div className="@container min-w-0">
			<AnalyticsBreadcrumb current="Cost Comparison" />
			<header className="mb-7">
				<h1 className="text-3xl font-bold tracking-tight text-app-text-strong @lg:text-4xl">Cost Comparison</h1>
				<p className="mt-3 text-app-text-muted">Compare planned and actual production costs.</p>
			</header>
			<AnimatePresence mode="wait" initial={false}>
				{selected ? (
					<motion.div key="selected" initial={{ opacity: 0, y: reduced ? 0 : 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={transition}>
						<SelectedSourceToolbar source={selected} onBack={() => setSelected(null)} onChange={changeSource} />
						<ComparisonWorkspace source={selected} />
					</motion.div>
				) : (
					<motion.div key="sources" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={transition} className="min-w-0 space-y-4 @lg:space-y-5">
						{showSourceSwitcher ? (
							<SourceSwitcher value={mode} onChange={setMode} />
						) : (
							<div className="flex justify-end">
								<button type="button" onClick={changeSource} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-app-border bg-app-surface px-3 text-sm font-semibold text-primary-700 hover:bg-app-surface-muted focus-visible:outline-2 focus-visible:outline-primary-500 dark:text-primary-300">
									<RefreshCw className="size-4" aria-hidden="true" /> Change source
								</button>
							</div>
						)}
						<AnimatePresence mode="wait" initial={false}>
							<motion.div key={mode} initial={{ opacity: 0, y: reduced ? 0 : 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={transition}>
								{mode === "project" ? (
									<ProjectBrowser state={projectBrowser} onStateChange={setProjectBrowser} onSelect={(project) => selectSource({ kind: "project", project })} />
								) : (
									<ExcelDropzone onSelect={(file) => selectSource({ kind: "excel", file })} />
								)}
							</motion.div>
						</AnimatePresence>
					</motion.div>
				)}
			</AnimatePresence>
		</div>
	);
}
