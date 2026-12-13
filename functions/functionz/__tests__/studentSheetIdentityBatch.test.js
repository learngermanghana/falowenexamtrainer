const {getIdentityColumnValues}=require("../studentsSheet");
test("batches identity lookup and preserves empty row offsets",async()=>{
  const batchGet=jest.fn(async()=>({data:{valueRanges:[{values:[[" code "],[],["next"]]},{values:[["mail@example.test"]]}]}}));
  const get=jest.fn();
  const sheets={spreadsheets:{values:{batchGet,get}}};
  expect(await getIdentityColumnValues(sheets,"sheet","students",[0,null,2])).toEqual([["code","","next"],[],["mail@example.test"]]);
  expect(batchGet).toHaveBeenCalledTimes(1);
  expect(batchGet).toHaveBeenCalledWith({spreadsheetId:"sheet",ranges:["students!A2:A","students!C2:C"],majorDimension:"ROWS"});
  expect(get).not.toHaveBeenCalled();
});
test("rejects incomplete identity lookups rather than risking duplicate rows",async()=>{
 const sheets={spreadsheets:{values:{batchGet:async()=>({data:{valueRanges:[{}]}})}}};
 await expect(getIdentityColumnValues(sheets,"sheet","students",[0,1,2])).rejects.toThrow("incomplete ranges");
});
