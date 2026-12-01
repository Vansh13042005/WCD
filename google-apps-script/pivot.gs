/**
 * Google Sheet mein ASLI pivot table banata hai (click karke data dekhne ke liye).
 * Pehle software se download hui Excel file ko Google Sheet mein kholo.
 * Phir: Extensions > Apps Script > ye poora code paste karo > Save > createPivot chalao.
 */
const USE_UNIQUE = false; // true karne par LR No ka COUNTUNIQUE, false par COUNTA

function createPivot() {
  const ss = SpreadsheetApp.getActive();
  const src = ss.getSheetByName('Bucketed Data');
  if (!src) throw new Error('"Bucketed Data" naam ki sheet nahi mili');

  const lastRow = src.getLastRow();
  const lastCol = src.getLastColumn();
  const headers = src.getRange(1, 1, 1, lastCol).getValues()[0].map(String);
  const col = (name) => {
    const i = headers.findIndex((h) => h.trim().toLowerCase() === name.toLowerCase());
    if (i < 0) throw new Error('Column nahi mila: ' + name);
    return i + 1;
  };

  const NAME = 'Plant Block Pivot';
  const old = ss.getSheetByName(NAME);
  if (old) ss.deleteSheet(old);
  const sheet = ss.insertSheet(NAME);

  const pivot = sheet.getRange(1, 1).createPivotTable(src.getRange(1, 1, lastRow, lastCol));
  pivot.addRowGroup(col('Plant Name')).showTotals(false).sortAscending();
  pivot.addRowGroup(col('Block Name 1')).showTotals(false).sortAscending();
  pivot.addColumnGroup(col('Distance Bucket')).showTotals(true).sortAscending();
  pivot.addFilter(col('Distance Bucket'), SpreadsheetApp.newFilterCriteria().whenCellNotEmpty().build());
  const fn = USE_UNIQUE
    ? SpreadsheetApp.PivotTableSummarizeFunction.COUNTUNIQUE
    : SpreadsheetApp.PivotTableSummarizeFunction.COUNTA;
  pivot.addPivotValue(col('LR No'), fn).setDisplayName('Trip Count');
}
