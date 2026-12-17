import { Fragment } from "react";
import type { ComparisonLengths, PackageLengths } from "../types";

const fields = [
	{ key: "internal_length", label: "Internal length" },
	{ key: "external_length", label: "External length" },
] as const;

function LengthValue({
	info,
	field,
}: {
	info: PackageLengths | null;
	field: keyof PackageLengths;
}) {
	const value = info?.[field];
	return (
		<span className="font-medium tabular-nums text-app-text-strong">
			{value == null ? "Not recorded" : `${value} cm`}
		</span>
	);
}

export function ComparisonResults({
	lengths,
	status,
	onRetry,
}: {
	lengths: ComparisonLengths | undefined;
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
				{lengths ? (
					<>
						{["original", "final"].map((side) => (
							<h3
								key={side}
								className="px-3 pb-2 pt-4 text-sm font-semibold text-app-text-strong @lg:px-4"
							>
								Packaging Specifications
							</h3>
						))}
						{fields.map(({ key, label }) => (
							<Fragment key={key}>
								{(["original", "final"] as const).map((side) => (
									<div
										key={side}
										className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-3 gap-y-1 px-3 py-2 text-sm @lg:px-4"
									>
										<span className="text-app-text-muted">{label}</span>
										<LengthValue info={lengths[side]} field={key} />
									</div>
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
