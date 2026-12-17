import { Fragment, type ReactNode } from "react";
import { comparisonStages, type StagePreference, type PackagingSectionId } from "../config/comparisonStages";
import type { ComparisonSpecifications, PackageSpecifications } from "../types";

const groups = {
	"internal-dimensions": {
		unit: "cm",
		fields: [
			{ key: "internal_length", label: "Length" },
			{ key: "internal_width", label: "Width" },
			{ key: "internal_height", label: "Height" },
		],
	},
	"external-dimensions": {
		unit: "cm",
		fields: [
			{ key: "external_length", label: "Length" },
			{ key: "external_width", label: "Width" },
			{ key: "external_height", label: "Height" },
		],
	},
	weight: {
		unit: "kg",
		fields: [
			{ key: "net_weight", label: "Net weight" },
			{ key: "tare", label: "Tare weight" },
			{ key: "gross_weight", label: "Gross weight" },
		],
	},
} as const satisfies Record<PackagingSectionId, { unit: string; fields: readonly { key: keyof PackageSpecifications; label: string }[] }>;

const stages = {
	original: {
		title: "Original Excel",
		dot: "bg-warning-500",
		value: "border-warning-500/30 bg-warning-500/10 text-warning-800 dark:text-warning-300",
	},
	final: {
		title: "Final Production",
		dot: "bg-success-500",
		value: "border-success-500/30 bg-success-500/10 text-success-800 dark:text-success-300",
	},
} as const;

const sides = ["original", "final"] as const;
type ComparisonSide = (typeof sides)[number];

function SpecificationValue({
	info,
	field,
	side,
	unit,
}: {
	info: PackageSpecifications | null;
	field: keyof PackageSpecifications;
	side: ComparisonSide;
	unit: string;
}) {
	const value = info?.[field];
	return (
		<span
			className={`inline-block min-w-0 max-w-full break-words rounded-md border px-2 py-1 text-sm font-medium tabular-nums ${
				value == null
					? "border-transparent text-app-text-muted"
					: stages[side].value
			}`}
		>
			{value == null ? "Not recorded" : `${value} ${unit}`}
		</span>
	);
}

const varianceColors = {
	positive: "text-success-800 dark:text-success-300",
	negative: "text-danger-800 dark:text-danger-300",
	neutral: "text-app-text-muted",
} as const;

const varianceFormat = new Intl.NumberFormat("en", {
	signDisplay: "exceptZero",
	maximumFractionDigits: 6,
	useGrouping: false,
});

function NumericVariance({
	original,
	final,
	unit,
}: {
	original: number | null | undefined;
	final: number | null | undefined;
	unit: string;
}) {
	// Avoid floating-point display artifacts when subtracting decimal measurements.
	const difference =
		original == null || final == null
			? null
			: Number((final - original).toFixed(6));
	const tone =
		difference == null || difference === 0
			? "neutral"
			: difference > 0
				? "positive"
				: "negative";

	return (
		<span className={`min-w-0 break-words font-medium tabular-nums ${varianceColors[tone]}`}>
			{difference == null ? (
				<span aria-label="Variance unavailable">—</span>
			) : (
				`${varianceFormat.format(difference)} ${unit}`
			)}
		</span>
	);
}

/** Shared row geometry; each section can supply its own variance renderer. */
function ComparisonRow({
	label,
	original,
	final,
	variance,
}: {
	label: string;
	original: ReactNode;
	final: ReactNode;
	variance: ReactNode;
}) {
	return (
		<div role="group" aria-label={label} className="col-span-3 grid grid-cols-subgrid">
			<div className="col-span-3 px-3 pt-2 text-xs font-medium text-app-text-muted @lg:px-4">
				{label}
			</div>
			<div className="flex min-w-0 items-center px-3 pb-2 pt-1 @lg:px-4">
				{original}
			</div>
			<div className="flex min-w-0 items-center px-3 pb-2 pt-1 @lg:px-4">
				{final}
			</div>
			<div className="flex min-w-0 items-center justify-center border-l border-app-border-muted px-1 pb-2 pt-1 text-sm">
				{variance}
			</div>
		</div>
	);
}

export function ComparisonResults({
	specifications,
	visibleStages,
	status,
	onRetry,
}: {
	specifications: ComparisonSpecifications | undefined;
	visibleStages: StagePreference[];
	status: string;
	onRetry?: () => void;
}) {
	return (
		<section
			aria-label="Comparison results"
			className="@container/results flex min-h-80 min-w-0 flex-1 flex-col overflow-x-auto rounded-xl border border-app-border bg-app-surface"
		>
			<div className="grid min-w-[18rem] flex-1 grid-cols-[minmax(0,2fr)_minmax(0,2fr)_minmax(5.5rem,1fr)] content-start">
				{sides.map((side) => (
					<h2
						key={side}
						className="flex min-h-14 min-w-0 items-center gap-1.5 border-b border-app-border px-2 text-xs @sm/results:text-sm font-semibold text-app-text-strong @lg:px-4"
					>
						<span
							aria-hidden="true"
							className={`size-2 shrink-0 rounded-full ${stages[side].dot}`}
						/>
						<span className="min-w-0 break-words">{stages[side].title}</span>
					</h2>
				))}
				<h2 className="flex min-h-14 items-center justify-center border-b border-l border-app-border px-1 text-sm font-semibold text-app-text-strong">
					Variance
				</h2>
				{visibleStages.length === 0 ? (
					<p role="status" className="col-span-3 px-3 py-8 text-center text-sm text-app-text-muted">
						Show a stage to view comparison results.
					</p>
				) : specifications ? (
					visibleStages.map(({ id, sections }) => {
						if (id !== "packaging") return null;
						return (
							<Fragment key={id}>
								<h3 className="col-span-3 px-3 pb-2 pt-4 text-sm font-semibold text-app-text-strong @lg:px-4">
									{comparisonStages.packaging.label}
								</h3>
								{sections.map(({ id: sectionId }) => {
									const definition = comparisonStages.packaging.sections.find((section) => section.id === sectionId);
									if (!definition) return null;
									const { fields, unit } = groups[definition.id];
									return (
									<Fragment key={sectionId}>
										<h4 className="col-span-3 border-t border-app-border bg-app-surface-muted px-3 py-2 text-sm font-medium text-app-text-muted @lg:px-4">
											{definition.label}
										</h4>
										{fields.map(({ key, label }) => (
											<ComparisonRow
												key={key}
												label={label}
												original={<SpecificationValue info={specifications.original} field={key} side="original" unit={unit} />}
												final={<SpecificationValue info={specifications.final} field={key} side="final" unit={unit} />}
												variance={
													<NumericVariance
														original={specifications.original?.[key]}
														final={specifications.final?.[key]}
														unit={unit}
													/>
												}
											/>
										))}
									</Fragment>
									);
								})}
							</Fragment>
						);
					})
				) : (
					<div className="col-span-3 py-8 text-center text-sm text-app-text-muted">
						<div
							role={onRetry ? "alert" : "status"}
							className="relative mx-auto w-fit max-w-full bg-app-surface px-3"
						>
							{status}
							{onRetry && (
								<button
									type="button"
									onClick={onRetry}
									className="ml-2 font-medium text-primary-700 underline dark:text-primary-300"
								>
									Retry
								</button>
							)}
						</div>
					</div>
				)}
			</div>
		</section>
	);
}
