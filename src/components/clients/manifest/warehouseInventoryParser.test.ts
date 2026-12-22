import { describe, expect, it } from "vitest";
import { looksLikeWarehouseWorksheet, parseWarehouseInventory, warehouseRowsForPreview } from "./warehouseInventoryParser";
const sheet = (rows:string[][]) => ({name:"List of Inventory",rowCount:rows.length,getCellText:(r:number,c:number)=>rows[r-1]?.[c-1]??""});
const header=["Item","Description","Storeroom","Current Balance","Default Bin","Remarks "];
describe("warehouse list parser",()=>{
	it("maps by header, preserves zero and leading zeros, and keeps multiple locations",()=>{
		const rows=parseWarehouseInventory(sheet([["Default Bin","Current Balance","Item","Storeroom","Description"],["B01","0","00123","ROOM1","Pump"],["B02","1,200","00123","ROOM2","Pump"]]));
		expect(rows).toHaveLength(2);
		expect(rows.map(r=>r.qty)).toEqual([0,1200]);
		expect(rows[0].item_num).toBe("00123");
		expect(warehouseRowsForPreview(rows).every(r=>r.destination==="UNASSIGNED")).toBe(true);
	});
	it("rejects a duplicate location and invalid or empty quantities",()=>{
		const a=["N001","Valve","ROOM","2","B01",""];
		expect(()=>parseWarehouseInventory(sheet([header,a,a]))).toThrow(/duplicate/);
		for(const qty of ["","-2","1.5","1,2","bad"]){
			expect(()=>parseWarehouseInventory(sheet([header,["N001","Valve","ROOM",qty,"B01",""]]))).toThrow();
		}
	});
	it("recognizes incomplete warehouse headers but rejects them instead of guessing",()=>{
		const s=sheet([["Item","Current Balance","Default Bin"],["A","1","B"]]);
		expect(looksLikeWarehouseWorksheet(s)).toBe(true);
		expect(()=>parseWarehouseInventory(s)).toThrow(/missing column/);
	});
});
