import { Fragment } from "react";
import type { ComparisonDimensions, PackageDimensions } from "../types";

const groups = [
	{
		title: "Internal dimensions",
		fields: [
			{ key: "internal_length", label: "Length" },
			{ key: "internal_width", label: "Width" },
			{ key: "internal_height", label: "Height" },
		],
	},
	{
		title: "External dimensions",
		fields: [
			{ key: "external_length", label: "Length" },
			{ key: "external_width", label: "Width" },
			{ key: "external_height", label: "Height" },
		],
	},
] as const;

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

function DimensionValue({
	info,
	field,
	side,
}: {
	info: PackageDimensions | null;
	field: keyof PackageDimensions;
	side: ComparisonSide;
}) {
	const value = info?.[field];
	return (
		<span
			className={`inline-flex max-w-full items-center rounded-md border px-2 py-1 font-medium tabular-nums ${
				value == null
					? "border-transparent text-app-text-muted"
					: `whitespace-nowrap ${stages[side].value}`
			}`}
		>
			{value == null ? "Not recorded" : `${value} cm`}
		</span>
	);
}

export function ComparisonResults({
	dimensions,
	status,
	onRetry,
}: {
	dimensions: ComparisonDimensions | undefined;
	status: string;
	onRetry?: () => void;
}) {
	return (
		<section
			aria-label="Comparison results"
			className="@container/results flex min-h-80 min-w-0 flex-1 flex-col overflow-hidden rounded-xl border border-app-border bg-app-surface"
		>
			<div className="relative grid flex-1 grid-cols-2 content-start">
				<div
					aria-hidden="true"
					className="pointer-events-none absolute inset-y-0 left-1/2 border-l border-app-border"
				/>
				{sides.map((side) => (
					<h2
						key={side}
						className="flex min-h-14 items-center gap-2 border-b border-app-border px-3 font-semibold text-app-text-strong @lg:px-4"
					>
						<span
							aria-hidden="true"
							className={`size-2 shrink-0 rounded-full ${stages[side].dot}`}
						/>
						{stages[side].title}
					</h2>
				))}
				{dimensions ? (
					<>
						{sides.map((side) => (
							<h3
								key={side}
								className="px-3 pb-2 pt-4 text-sm font-semibold text-app-text-strong @lg:px-4"
							>
								Packaging Specifications
							</h3>
						))}
						{groups.map(({ title, fields }) => (
							<Fragment key={title}>
								{sides.map((side) => (
									<h4
										key={side}
										className="border-t border-app-border px-3 pb-1 pt-3 text-sm font-medium text-app-text-muted @lg:px-4"
									>
										{title}
									</h4>
								))}
								{fields.map(({ key, label }) => (
									<Fragment key={key}>
										{sides.map((side) => (
											<div
												key={side}
												className="flex min-w-0 flex-col items-start gap-x-2 gap-y-1 px-3 py-1.5 text-sm @lg:px-4 @md/results:flex-row @md/results:items-center @md/results:justify-between"
											>
												<span className="text-app-text-muted">{label}</span>
												<DimensionValue
													info={dimensions[side]}
													field={key}
													side={side}
												/>
											</div>
										))}
									</Fragment>
								))}
							</Fragment>
						))}
					</>
				) : (
					<div className="col-span-2 py-8 text-center text-sm text-app-text-muted">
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
