import { Fragment, type ReactNode } from "react";
import { comparisonStages, type StagePreference, type PackagingSectionId } from "../config/comparisonStages";
import type { ComparisonSpecifications, PackageSpecifications, SpecificationChoice } from "../types";

type FieldKeys<T> = {
	[K in keyof PackageSpecifications]: PackageSpecifications[K] extends T ? K : never;
}[keyof PackageSpecifications];

type SpecificationField =
	| { kind: "numeric"; key: FieldKeys<number | null>; label: string; unit?: string }
	| { kind: "category"; key: FieldKeys<SpecificationChoice | null>; label: string };

const groups = {
	general: [
		{ kind: "numeric", key: "quantity", label: "Quantity" },
		{ kind: "category", key: "box_type", label: "Box type" },
		{ kind: "category", key: "packing_type", label: "Packing type" },
	],
	"sei-classification": [
		{ kind: "category", key: "sei_category", label: "Category" },
		{ kind: "category", key: "sei_protection", label: "Protection index" },
	],
	"internal-dimensions": [
		{ kind: "numeric", key: "internal_length", label: "Length", unit: "cm" },
		{ kind: "numeric", key: "internal_width", label: "Width", unit: "cm" },
		{ kind: "numeric", key: "internal_height", label: "Height", unit: "cm" },
	],
	"external-dimensions": [
		{ kind: "numeric", key: "external_length", label: "Length", unit: "cm" },
		{ kind: "numeric", key: "external_width", label: "Width", unit: "cm" },
		{ kind: "numeric", key: "external_height", label: "Height", unit: "cm" },
	],
	weight: [
		{ kind: "numeric", key: "net_weight", label: "Net weight", unit: "kg" },
		{ kind: "numeric", key: "tare", label: "Tare weight", unit: "kg" },
		{ kind: "numeric", key: "gross_weight", label: "Gross weight", unit: "kg" },
	],
} as const satisfies Record<PackagingSectionId, readonly SpecificationField[]>;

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
	value,
	side,
}: {
	value: string | null;
	side: ComparisonSide;
}) {
	return (
		<span
			className={`inline-block min-w-0 max-w-full break-words rounded-md border px-2 py-1 text-sm font-medium tabular-nums ${
				value == null
					? "border-transparent text-app-text-muted"
					: stages[side].value
			}`}
		>
			{value ?? "Not recorded"}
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

function withUnit(value: number | string, unit?: string) {
	return unit ? `${value} ${unit}` : String(value);
}

function VarianceValue({
	value,
	tone,
}: {
	value: string | null;
	tone: keyof typeof varianceColors;
}) {
	return (
		<span className={`min-w-0 break-words font-medium tabular-nums ${varianceColors[tone]}`}>
			{value == null ? <span aria-label="Variance unavailable">—</span> : value}
		</span>
	);
}

function NumericVariance({
	original,
	final,
	unit,
}: {
	original: number | null | undefined;
	final: number | null | undefined;
	unit?: string;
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

	return <VarianceValue value={difference == null ? null : withUnit(varianceFormat.format(difference), unit)} tone={tone} />;
}

function CategoricalVariance({ original, final }: {
	original: SpecificationChoice | null | undefined;
	final: SpecificationChoice | null | undefined;
}) {
	const changed = original == null || final == null ? null : original.id !== final.id;
	return <VarianceValue value={changed == null ? null : changed ? "Changed" : "Unchanged"} tone={changed ? "negative" : "neutral"} />;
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

function ComparisonFieldRow({
	field,
	specifications,
}: {
	field: SpecificationField;
	specifications: ComparisonSpecifications;
}) {
	if (field.kind === "numeric") {
		const original = specifications.original?.[field.key];
		const final = specifications.final?.[field.key];
		return (
			<ComparisonRow
				label={field.label}
				original={<SpecificationValue value={original == null ? null : withUnit(original, field.unit)} side="original" />}
				final={<SpecificationValue value={final == null ? null : withUnit(final, field.unit)} side="final" />}
				variance={<NumericVariance original={original} final={final} unit={field.unit} />}
			/>
		);
	}

	const original = specifications.original?.[field.key];
	const final = specifications.final?.[field.key];
	const label = (choice: SpecificationChoice | null | undefined) =>
		choice == null ? null : (choice.label ?? "Name unavailable");
	return (
		<ComparisonRow
			label={field.label}
			original={<SpecificationValue value={label(original)} side="original" />}
			final={<SpecificationValue value={label(final)} side="final" />}
			variance={<CategoricalVariance original={original} final={final} />}
		/>
	);
}

export function ComparisonResults({
	specifications,
	visibleStages,
	hasAvailableStages,
	status,
	onRetry,
}: {
	specifications: ComparisonSpecifications | undefined;
	visibleStages: StagePreference[];
	hasAvailableStages: boolean;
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
				{hasAvailableStages && visibleStages.length === 0 ? (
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
									const fields = groups[definition.id];
									return (
									<Fragment key={sectionId}>
										<h4 className="col-span-3 border-t border-app-border bg-app-surface-muted px-3 py-2 text-sm font-medium text-app-text-muted @lg:px-4">
											{definition.label}
										</h4>
										{fields.map((field) => (
											<ComparisonFieldRow key={field.key} field={field} specifications={specifications} />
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
