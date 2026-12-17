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

function DimensionValue({
	info,
	field,
}: {
	info: PackageDimensions | null;
	field: keyof PackageDimensions;
}) {
	const value = info?.[field];
	return (
		<span className="font-medium tabular-nums text-app-text-strong">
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
			className="flex min-h-80 min-w-0 flex-1 flex-col overflow-hidden rounded-xl border border-app-border bg-app-surface"
		>
			<div className="relative grid flex-1 grid-cols-2 content-start">
				<div
					aria-hidden="true"
					className="pointer-events-none absolute inset-y-0 left-1/2 border-l border-app-border"
				/>
				{["Original Excel", "Final Production"].map((title) => (
					<h2
						key={title}
						className="flex min-h-14 items-center border-b border-app-border px-3 font-semibold text-app-text-strong @lg:px-4"
					>
						{title}
					</h2>
				))}
				{dimensions ? (
					<>
						{["original", "final"].map((side) => (
							<h3
								key={side}
								className="px-3 pb-2 pt-4 text-sm font-semibold text-app-text-strong @lg:px-4"
							>
								Packaging Specifications
							</h3>
						))}
						{groups.map(({ title, fields }) => (
							<Fragment key={title}>
								{["original", "final"].map((side) => (
									<h4
										key={side}
										className="border-t border-app-border px-3 pb-1 pt-3 text-sm font-medium text-app-text-muted @lg:px-4"
									>
										{title}
									</h4>
								))}
								{fields.map(({ key, label }) => (
									<Fragment key={key}>
										{(["original", "final"] as const).map((side) => (
											<div
												key={side}
												className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-3 gap-y-1 px-3 py-2 text-sm @lg:px-4"
											>
												<span className="text-app-text-muted">{label}</span>
												<DimensionValue info={dimensions[side]} field={key} />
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
