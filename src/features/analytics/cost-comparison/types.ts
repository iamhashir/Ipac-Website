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

export interface ComparisonPackage {
	id: string;
	package_number: number;
	description: string | null;
}

export interface ComparisonBox {
	id: string;
	instance_number: number;
	ipac_reference: string | null;
}

export interface PackageLengths {
	internal_length: number | null;
	external_length: number | null;
}

export interface ComparisonLengths {
	original: PackageLengths | null;
	final: PackageLengths | null;
}
