import { ArrowRight, Loader2, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { useComparisonProjects } from "../hooks/useComparisonProjects";
import type { ProjectSummary } from "../types";

export function ProjectBrowser({ onSelect }: { onSelect: (project: ProjectSummary) => void }) {
	const { data, isPending, isError, refetch } = useComparisonProjects();
	const [search, setSearch] = useState("");
	const [client, setClient] = useState("");
	const [page, setPage] = useState(0);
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
		<section className="overflow-hidden rounded-2xl border border-app-border bg-app-surface">
			<div className="p-5 sm:p-6">
				<h2 className="text-xl font-semibold text-app-text-strong">Select a project</h2>
				<div className="mt-4 flex flex-col gap-3 sm:flex-row">
					<div className="relative min-w-0 flex-1">
						<Search className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-app-text-muted" aria-hidden="true" />
						<input type="search" aria-label="Search by project name or reference" placeholder="Search by project name or reference" value={search} onChange={(event) => { setSearch(event.target.value); setPage(0); }} className="h-12 w-full rounded-lg border border-app-border bg-app-input pl-10 pr-3 text-sm text-app-text-strong placeholder:text-app-text-muted focus-visible:outline-2 focus-visible:outline-primary-500" />
					</div>
					<select aria-label="Filter by client" value={client} onChange={(event) => { setClient(event.target.value); setPage(0); }} className="h-12 max-w-full rounded-lg border border-app-border bg-app-input px-3 text-sm text-app-text-strong focus-visible:outline-2 focus-visible:outline-primary-500 sm:max-w-52">
						<option value="">All clients</option>
						{clients.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
					</select>
				</div>
			</div>
			{isPending ? <div role="status" className="flex min-h-48 items-center justify-center gap-2 border-t border-app-border text-sm text-app-text-muted"><Loader2 className="size-5 animate-spin motion-reduce:animate-none" aria-hidden="true" /> Loading projects…</div>
				: isError ? <div role="alert" className="flex min-h-48 flex-col items-center justify-center gap-3 border-t border-app-border text-sm text-app-text-muted"><p>Unable to load projects.</p><button type="button" onClick={() => void refetch()} className="rounded-lg border border-app-border px-4 py-2 font-medium text-primary-700 dark:text-primary-300">Retry</button></div>
				: <>
					<div className="overflow-x-auto">
						<table className="w-full min-w-[34rem] text-left text-sm">
							<thead className="border-y border-app-border bg-app-surface-muted text-app-text-muted">
								<tr><th scope="col" className="px-5 py-3 font-medium sm:px-6">Project</th><th scope="col" className="px-4 py-3 font-medium">Client</th><th scope="col" className="px-4 py-3 font-medium">Status</th><th scope="col" className="w-12"><span className="sr-only">Select</span></th></tr>
							</thead>
							<tbody className="divide-y divide-app-border">
								{filtered.slice(currentPage * pageSize, (currentPage + 1) * pageSize).map((project) => (
									<tr key={project.id} className="group hover:bg-app-surface-muted">
										<td className="px-5 py-3 sm:px-6"><button type="button" onClick={() => onSelect(project)} className="text-left font-semibold text-app-text-strong hover:text-primary-700 hover:underline focus-visible:outline-2 focus-visible:outline-primary-500 dark:hover:text-primary-300">{project.name}</button>{project.reference && <div className="mt-1 text-xs text-app-text-muted">{project.reference}</div>}</td>
										<td className="px-4 py-3 text-app-text">{project.clientName ?? "—"}</td>
										<td className="px-4 py-3 text-app-text-muted capitalize">{project.status?.replace(/_/g, " ") ?? "—"}</td>
										<td className="pr-4"><button type="button" onClick={() => onSelect(project)} aria-label={`Select ${project.name}`} className="flex size-10 items-center justify-center rounded-lg text-primary-700 hover:bg-primary-100 focus-visible:outline-2 focus-visible:outline-primary-500 dark:text-primary-300 dark:hover:bg-primary-950"><ArrowRight className="size-4" aria-hidden="true" /></button></td>
									</tr>
								))}
								{!filtered.length && <tr><td colSpan={4} className="py-12 text-center text-app-text-muted">No projects found.</td></tr>}
							</tbody>
						</table>
					</div>
					{filtered.length > pageSize && <div className="flex flex-wrap items-center justify-between gap-3 border-t border-app-border p-4 text-sm text-app-text-muted">
						<span>{currentPage * pageSize + 1}–{Math.min(filtered.length, (currentPage + 1) * pageSize)} of {filtered.length}</span>
						<div className="flex gap-2">
							<button type="button" disabled={currentPage === 0} onClick={() => setPage(currentPage - 1)} className="rounded-lg border border-app-border px-3 py-2 disabled:opacity-40">Previous</button>
							<button type="button" disabled={currentPage >= totalPages - 1} onClick={() => setPage(currentPage + 1)} className="rounded-lg border border-app-border px-3 py-2 disabled:opacity-40">Next</button>
						</div>
					</div>}
				</>}
		</section>
	);
}
