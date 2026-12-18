// Google Apps Script for the Hayya tour survey sheet.
// In the Google Sheet: Extensions → Apps Script, replace everything with this and save.
// First time: Deploy → New deployment → Web app (Execute as: Me, Who has access: Anyone), then paste the
// Web app URL into src/lib/survey/sheet.ts.
// After changing this script: Deploy → Manage deployments → ✏️ Edit → Version: New version → Deploy
// (keeps the same URL, so nothing in the app needs to change).
//
// Each login gets its own tab, headed with that login's questions. The app sends the tab name, the headers
// and the answers already written out in words; this script adds the row and keeps the tab readable.

const WIDTHS = [150, 90, 190, 190, 190, 210, 210, 380, 210];

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const d = JSON.parse(e.postData.contents);
    const book = SpreadsheetApp.getActiveSpreadsheet();
    const name = String(d.tab || "Answers").slice(0, 90);
    let sheet = book.getSheetByName(name);
    if (!sheet) sheet = book.insertSheet(name);
    const headers = d.headers || [];
    const cols = headers.length;

    if (sheet.getLastRow() === 0) {
      sheet.appendRow(headers);
      const head = sheet.getRange(1, 1, 1, cols);
      head.setFontWeight("bold").setBackground("#f1e6d4").setWrap(true).setVerticalAlignment("top");
      sheet.setFrozenRows(1);
      sheet.setRowHeight(1, 80);
      WIDTHS.slice(0, cols).forEach((w, i) => sheet.setColumnWidth(i + 1, w));
      sheet.hideColumns(cols); // the response id is only there to stop duplicates
    }

    const id = String(d.id || "");
    // A resent answer (same id) is not added twice.
    const already = id && sheet.getRange(1, cols, Math.max(1, sheet.getLastRow()), 1).createTextFinder(id).matchEntireCell(true).findNext();
    if (!already) {
      const safe = (v) => (v === null || v === undefined ? "" : /^[=+\-@]/.test(String(v)) ? "'" + v : v);
      sheet.appendRow([new Date()].concat((d.values || []).map(safe)));
      const row = sheet.getLastRow();
      sheet.getRange(row, 1).setNumberFormat("d mmm yyyy, h:mm am/pm");
      sheet.getRange(row, 1, 1, cols).setWrap(true).setVerticalAlignment("top");
    }
    return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ ok: false })).setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}
