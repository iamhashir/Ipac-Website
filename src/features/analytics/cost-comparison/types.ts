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

export interface PackageDimensions {
	internal_length: number | null;
	internal_width: number | null;
	internal_height: number | null;
	external_length: number | null;
	external_width: number | null;
	external_height: number | null;
}

export interface ComparisonDimensions {
	original: PackageDimensions | null;
	final: PackageDimensions | null;
}
