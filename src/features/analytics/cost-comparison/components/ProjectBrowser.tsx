import { ArrowRight, Loader2, Search } from "lucide-react";
import { useMemo } from "react";
import { useComparisonProjects } from "../hooks/useComparisonProjects";
import type { ProjectBrowserState, ProjectSummary } from "../types";

export function ProjectBrowser({ state, onStateChange, onSelect }: { state: ProjectBrowserState; onStateChange: (state: ProjectBrowserState) => void; onSelect: (project: ProjectSummary) => void }) {
	const { data, isPending, isError, refetch } = useComparisonProjects();
	const { search, client, page } = state;
	const projects = data ?? [];
	const clients = useMemo(() => {
		const byId = new Map<string, string>();
		for (const project of data ?? []) {
			if (project.clientId && project.clientName) byId.set(project.clientId, project.clientName);
		}
		return Array.from(byId.entries()).sort((a, b) => a[1].localeCompare(b[1]));
	}, [data]);
	const term = search.trim().toLowerCase();
	const filtered = projects.filter((project) =>
		(!client || client === project.clientId) &&
		(!term || [project.name, project.reference].some((value) => value?.toLowerCase().includes(term))),
	);
	const pageSize = 10;
	const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
	const currentPage = Math.min(page, totalPages - 1);

	return (
		<section className="@container min-w-0 overflow-hidden rounded-2xl border border-app-border bg-app-surface">
			<div className="p-4 @lg:p-6">
				<h2 className="text-xl font-semibold text-app-text-strong">Select a project</h2>
				<div className="mt-4 flex min-w-0 flex-col gap-3 @lg:flex-row">
					<div className="relative min-w-0 flex-1">
						<Search className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-app-text-muted" aria-hidden="true" />
						<input type="search" aria-label="Search by project name or reference" placeholder="Search by project name or reference" value={search} onChange={(event) => onStateChange({ ...state, search: event.target.value, page: 0 })} className="h-12 w-full rounded-lg border border-app-border bg-app-input pl-10 pr-3 text-sm text-app-text-strong placeholder:text-app-text-muted focus-visible:outline-2 focus-visible:outline-primary-500" />
					</div>
					<select aria-label="Filter by client" value={client} onChange={(event) => onStateChange({ ...state, client: event.target.value, page: 0 })} className="h-12 w-full min-w-0 rounded-lg border border-app-border bg-app-input px-3 text-sm text-app-text-strong focus-visible:outline-2 focus-visible:outline-primary-500 @lg:w-48 @lg:shrink-0">
						<option value="">All clients</option>
						{clients.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
					</select>
				</div>
			</div>
			{isPending ? <div role="status" className="flex min-h-48 items-center justify-center gap-2 border-t border-app-border text-sm text-app-text-muted"><Loader2 className="size-5 animate-spin motion-reduce:animate-none" aria-hidden="true" /> Loading projects…</div>
				: isError ? <div role="alert" className="flex min-h-48 flex-col items-center justify-center gap-3 border-t border-app-border text-sm text-app-text-muted"><p>Unable to load projects.</p><button type="button" onClick={() => void refetch()} className="rounded-lg border border-app-border px-4 py-2 font-medium text-primary-700 dark:text-primary-300">Retry</button></div>
				: <>
					<div className="min-w-0">
						<table className="w-full table-fixed text-left text-sm">
							<thead className="border-y border-app-border bg-app-surface-muted text-app-text-muted">
								<tr><th scope="col" className="px-4 py-3 font-medium @xl:w-[44%] @lg:px-6">Project</th><th scope="col" className="hidden px-3 py-3 font-medium @xl:table-cell @xl:w-[26%]">Client</th><th scope="col" className="hidden px-3 py-3 font-medium @xl:table-cell">Status</th><th scope="col" className="w-14"><span className="sr-only">Select</span></th></tr>
							</thead>
							<tbody className="divide-y divide-app-border">
								{filtered.slice(currentPage * pageSize, (currentPage + 1) * pageSize).map((project) => (
									<tr key={project.id} className="group hover:bg-app-surface-muted">
										<td className="px-4 py-3 align-middle @lg:px-6">
											<button type="button" onClick={() => onSelect(project)} className="block min-h-6 max-w-full text-left font-semibold leading-snug text-app-text-strong [overflow-wrap:anywhere] hover:text-primary-700 hover:underline focus-visible:outline-2 focus-visible:outline-primary-500 dark:hover:text-primary-300">{project.name}</button>
											{project.reference && <div className="mt-1 text-xs text-app-text-muted [overflow-wrap:anywhere]">{project.reference}</div>}
											<div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-app-text-muted @xl:hidden">
												{project.clientName && <span className="min-w-0 [overflow-wrap:anywhere]">{project.clientName}</span>}
												{project.clientName && project.status && <span aria-hidden="true">·</span>}
												{project.status && <span className="capitalize [overflow-wrap:anywhere]">{project.status.replace(/_/g, " ")}</span>}
											</div>
										</td>
										<td className="hidden px-3 py-3 text-app-text [overflow-wrap:anywhere] @xl:table-cell">{project.clientName ?? "—"}</td>
										<td className="hidden px-3 py-3 text-app-text-muted capitalize [overflow-wrap:anywhere] @xl:table-cell">{project.status?.replace(/_/g, " ") ?? "—"}</td>
										<td className="pr-2 align-middle"><button type="button" onClick={() => onSelect(project)} aria-label={`Select ${project.name}`} className="flex size-11 items-center justify-center rounded-lg text-primary-700 hover:bg-primary-100 focus-visible:outline-2 focus-visible:outline-primary-500 dark:text-primary-300 dark:hover:bg-primary-950"><ArrowRight className="size-4" aria-hidden="true" /></button></td>
									</tr>
								))}
								{!filtered.length && <tr><td colSpan={4} className="py-12 text-center text-app-text-muted">No projects found.</td></tr>}
							</tbody>
						</table>
					</div>
					{filtered.length > pageSize && <div className="flex flex-wrap items-center justify-between gap-3 border-t border-app-border p-3 text-sm text-app-text-muted @lg:p-4">
						<span>{currentPage * pageSize + 1}–{Math.min(filtered.length, (currentPage + 1) * pageSize)} of {filtered.length}</span>
						<div className="flex gap-2">
							<button type="button" disabled={currentPage === 0} onClick={() => onStateChange({ ...state, page: currentPage - 1 })} className="min-h-11 rounded-lg border border-app-border px-3 py-2 focus-visible:outline-2 focus-visible:outline-primary-500 disabled:opacity-40">Previous</button>
							<button type="button" disabled={currentPage >= totalPages - 1} onClick={() => onStateChange({ ...state, page: currentPage + 1 })} className="min-h-11 rounded-lg border border-app-border px-3 py-2 focus-visible:outline-2 focus-visible:outline-primary-500 disabled:opacity-40">Next</button>
						</div>
					</div>}
				</>}
		</section>
	);
}
