import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import { AnalyticsBreadcrumb } from "../../components/AnalyticsBreadcrumb";
import type { SelectedSource, SourceMode } from "../types";
import { ExcelDropzone } from "./ExcelDropzone";
import { ProjectBrowser } from "./ProjectBrowser";
import { SelectedSourceToolbar } from "./SelectedSourceToolbar";
import { SourceSwitcher } from "./SourceSwitcher";

export function CostComparisonHome() {
	const [mode, setMode] = useState<SourceMode>("project");
	const [selected, setSelected] = useState<SelectedSource | null>(null);
	const reduced = useReducedMotion();
	const transition = { duration: reduced ? 0 : 0.18 };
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
						<SelectedSourceToolbar source={selected} onChange={() => setSelected(null)} />
						<p role="status" className="mt-5 text-sm text-app-text-muted">Analysis is not available yet.</p>
					</motion.div>
				) : (
					<motion.div key="sources" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={transition} className="min-w-0 space-y-4 @lg:space-y-5">
						<SourceSwitcher value={mode} onChange={setMode} />
						<AnimatePresence mode="wait" initial={false}>
							<motion.div key={mode} initial={{ opacity: 0, y: reduced ? 0 : 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={transition}>
								{mode === "project" ? <ProjectBrowser onSelect={(project) => setSelected({ kind: "project", project })} /> : <ExcelDropzone onSelect={(file) => setSelected({ kind: "excel", file })} />}
							</motion.div>
						</AnimatePresence>
					</motion.div>
				)}
			</AnimatePresence>
		</div>
	);
}
