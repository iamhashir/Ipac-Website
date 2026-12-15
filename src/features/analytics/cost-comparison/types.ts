export type SourceMode = "excel" | "project";

export interface ProjectSummary {
	id: string;
	name: string;
	reference: string | null;
	clientId: string | null;
	clientName: string | null;
	status: string | null;
}

export type SelectedSource =
	| { kind: "excel"; file: File }
	| { kind: "project"; project: ProjectSummary };

export interface ProjectBrowserState {
	search: string;
	client: string;
	page: number;
}
