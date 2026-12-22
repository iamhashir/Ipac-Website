import type { ManifestRow, ManifestWorksheet } from "./manifestParser";

export interface WarehouseInventoryRow {
	item_num: string;
	description: string;
	storeroom: string;
	default_bin: string;
	qty: number;
	remarks: string;
}

const norm = (value: string) => value.trim().toLowerCase().replace(/\s+/g, " ");
const headers = (sheet: ManifestWorksheet) => {
	const columns = new Map<string, number>();
	for (let col = 1; col <= 60; col++) {
		const name = norm(sheet.getCellText(1, col));
		if (name && columns.has(name)) throw new Error(`Duplicate header: ${name}`);
		if (name) columns.set(name, col);
	}
	return columns;
};

/** Recognize the warehouse format before the positional manifest parser can read it. */
export function looksLikeWarehouseWorksheet(sheet: ManifestWorksheet): boolean {
	const names = Array.from({ length: 60 }, (_, i) => norm(sheet.getCellText(1, i + 1)));
	return names.includes("item") &&
		(names.includes("current balance") || names.includes("default bin") || names.includes("storeroom"));
}

export function parseWarehouseInventory(sheet: ManifestWorksheet): WarehouseInventoryRow[] {
	const columns = headers(sheet);
	for (const name of ["item","description","storeroom","current balance","default bin"]) {
		if (!columns.has(name)) throw new Error(`Warehouse file missing column: ${name}`);
	}
	const rows: WarehouseInventoryRow[] = [];
	const seen = new Set<string>();
	for (let row = 2; row <= sheet.rowCount; row++) {
		const get = (name: string) => columns.has(name) ? sheet.getCellText(row, columns.get(name)!).trim() : "";
		const item_num = get("item").toUpperCase();
		const description = get("description");
		const storeroom = get("storeroom").toUpperCase();
		const default_bin = get("default bin").toUpperCase();
		const remarks = get("remarks");
		const raw = get("current balance");
		if (!item_num && !description && !storeroom && !default_bin && !remarks && !raw) continue;
		// Accept whole numbers and correctly grouped thousands; do not turn blanks into zero.
		if (!item_num || !storeroom || !default_bin || !/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.0+)?$/.test(raw)) {
			throw new Error(`Row ${row}: item, storeroom, default bin and a non-negative whole quantity are required`);
		}
		const qty = Number(raw.replace(/,/g, ""));
		if (!Number.isSafeInteger(qty) || qty > 2147483647) throw new Error(`Row ${row}: quantity out of range`);
		const key = JSON.stringify([item_num,storeroom,default_bin]);
		if (seen.has(key)) throw new Error(`Row ${row}: duplicate item / storeroom / bin`);
		seen.add(key);
		rows.push({item_num,description,storeroom,default_bin,qty,remarks});
	}
	if (!rows.length) throw new Error("No warehouse inventory rows found");
	return rows;
}

/** Adapt only for the existing dry-run diff. The real apply preserves each storage row. */
export function warehouseRowsForPreview(rows: WarehouseInventoryRow[]): ManifestRow[] {
	return rows.map((r, i) => ({
		_row_id: String(i+2), _source_row_number: i+2, item_num:r.item_num,
		description:r.description, reference:r.default_bin, destination:"UNASSIGNED",
		expected_qty:r.qty, length:null,width:null,height:null, packing_raw:"",
		is_standard_box:false,category_raw:"",
	}));
}
