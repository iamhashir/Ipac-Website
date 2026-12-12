import { FileSpreadsheet, FolderOpen, Upload } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useRef, useState } from "react";
import type { DragEvent } from "react";
import { cn } from "@/lib/cn";

export function ExcelDropzone({ onSelect }: { onSelect: (file: File) => void }) {
	const input = useRef<HTMLInputElement>(null);
	const depth = useRef(0);
	const [dragging, setDragging] = useState(false);
	const [error, setError] = useState("");
	const reduceMotion = useReducedMotion();

	function accept(files: FileList | null) {
		if (!files?.length) return;
		const file = files[0];
		if (files.length !== 1 || !/\.xlsx$/i.test(file.name) || file.size === 0) {
			setError("Choose one non-empty .xlsx file.");
			return;
		}
		setError("");
		onSelect(file);
	}
	function drop(event: DragEvent<HTMLDivElement>) {
		event.preventDefault();
		depth.current = 0;
		setDragging(false);
		accept(event.dataTransfer.files);
	}

	return (
		<div>
			<motion.div
				animate={{ scale: dragging && !reduceMotion ? 1.01 : 1 }}
				transition={{ duration: reduceMotion ? 0 : 0.16 }}
				onDragEnter={(event) => { event.preventDefault(); depth.current += 1; setDragging(true); }}
				onDragOver={(event) => { event.preventDefault(); event.dataTransfer.dropEffect = "copy"; }}
				onDragLeave={(event) => { event.preventDefault(); depth.current = Math.max(0, depth.current - 1); if (!depth.current) setDragging(false); }}
				onDrop={drop}
				className={cn("flex min-h-72 min-w-0 flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-8 @lg:min-h-80 @lg:px-6 @lg:py-12 text-center transition-colors", dragging ? "border-primary-500 bg-primary-50 dark:bg-primary-950/40" : "border-app-border bg-app-surface hover:border-primary-400")}
			>
				<div className="relative mb-7 flex h-28 w-32 items-center justify-center" aria-hidden="true">
					<span className="absolute h-24 w-20 -rotate-12 rounded-xl border border-app-border bg-app-surface-muted" />
					<span className="absolute h-24 w-20 translate-x-5 rotate-12 rounded-xl border border-app-border bg-app-surface-muted" />
					<span className="relative flex h-24 w-20 items-center justify-center rounded-xl border border-success-200 bg-success-50 text-success-700 shadow-sm dark:border-success-800 dark:bg-success-950 dark:text-success-300">
						<FileSpreadsheet className="size-12" strokeWidth={1.5} />
					</span>
					<span className="absolute bottom-0 right-3 rounded-full border-2 border-app-surface bg-primary-600 p-2 text-white"><Upload className="size-4" /></span>
				</div>
				<h2 className="text-lg font-semibold text-app-text-strong @lg:text-xl">Drop your Excel workbook here</h2>
				<p className="mt-2 text-sm text-app-text-muted">or browse files from your computer</p>
				<input ref={input} type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" aria-label="Excel workbook" className="hidden" onChange={(event) => { accept(event.currentTarget.files); event.currentTarget.value = ""; }} />
				<button type="button" onClick={() => input.current?.click()} className="mt-6 inline-flex min-h-11 w-full max-w-64 items-center justify-center gap-2 @lg:w-auto rounded-lg bg-primary-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500">
					<FolderOpen className="size-4" aria-hidden="true" /> Browse files
				</button>
				<span className="mt-3 text-xs text-app-text-muted">.xlsx</span>
			</motion.div>
			{error && <p role="alert" className="mt-3 text-sm text-danger-700 dark:text-danger-300">{error}</p>}
		</div>
	);
}
