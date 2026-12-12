import { supabase } from "@/lib/supabase";
import type { ProjectSummary } from "../types";

interface ProjectRow {
	id: string;
	order_name: string;
	reference: string | null;
	client_id: string | null;
	production_status: string | null;
	clients: { name: string } | { name: string }[] | null;
}

/** Read-only, RLS-scoped metadata. No financial or production-detail fields. */
export async function fetchComparisonProjects(signal?: AbortSignal): Promise<ProjectSummary[]> {
	const size = 1000;
	const projects: ProjectSummary[] = [];
	for (let offset = 0; ; offset += size) {
		let query = supabase.from("orders")
			.select("id,order_name,reference,client_id,production_status,clients(name)")
			.order("created_at", { ascending: false })
			.order("id", { ascending: true })
			.range(offset, offset + size - 1);
		if (signal) query = query.abortSignal(signal);
		const { data, error } = await query;
		if (error) throw error;
		const rows = (data ?? []) as ProjectRow[];
		for (const row of rows) {
			const client = Array.isArray(row.clients) ? row.clients[0] : row.clients;
			projects.push({
				id: row.id,
				name: row.order_name,
				reference: row.reference,
				clientId: row.client_id,
				clientName: client?.name ?? null,
				status: row.production_status,
			});
		}
		if (rows.length < size) return projects;
	}
}
