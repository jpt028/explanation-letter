
/**
 * Google Apps Script backend for the Explanation Letter site.
 *
 * 1. Create a Google Sheet.
 * 2. Extensions > Apps Script, paste this file.
 * 3. Change ADMIN_PASSWORD below.
 * 4. Deploy > New deployment > Web app.
 *    Execute as: Me
 *    Who has access: Anyone
 * 5. Copy the /exec URL into config.js in the GitHub Pages repo.
 */

var SHEET_NAME = 'Submissions';
var ADMIN_PASSWORD = 'CHANGE_THIS_PASSWORD';

function doGet(e) {
  var params = e && e.parameter ? e.parameter : {};
  var callback = params.callback || '';
  var action = params.action || '';
  var result;
  if (action === 'list') {
    var password = params.password || '';
    if (password !== ADMIN_PASSWORD) {
      result = { ok: false, error: 'Incorrect password.' };
    } else {
      result = { ok: true, rows: readRows() };
    }
  } else {
    result = { ok: true, message: 'Explanation Letter endpoint is active.' };
  }
  return jsonp(result, callback);
}

function doPost(e) {
  try {
    var payload = JSON.parse(e.postData.contents);
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName(SHEET_NAME);
    if (!sheet) {
      sheet = ss.insertSheet(SHEET_NAME);
      sheet.appendRow([
        'Timestamp', 'Email', 'Name', 'Staff No.', 'Shift', 'Subject',
        'Data Integrity Error Description', 'Explanation', 'Staff Signature',
        'Supervisor Comments', 'Supervisor Signature', 'Manager Signature', 'ID'
      ]);
    }
    var id = Utilities.getUuid();
    sheet.appendRow([
      new Date(),
      payload.email || '',
      payload.name || '',
      payload.staff || '',
      payload.shift || '',
      payload.subject || '',
      payload.dataIntegrity || '',
      payload.explanation || '',
      payload.staffSignature || '',
      payload.comments || '',
      payload.supervisorSignature || '',
      payload.managerSignature || '',
      id
    ]);
    return output({ ok: true, id: id });
  } catch (err) {
    return output({ ok: false, error: String(err) });
  }
}

function readRows() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet || sheet.getLastRow() < 2) return [];
  var range = sheet.getRange(2, 1, sheet.getLastRow() - 1, 13);
  return range.getValues().map(function (row) {
    return row.map(function (cell) {
      return cell instanceof Date ? cell.toISOString() : cell;
    });
  });
}

function output(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function jsonp(obj, callback) {
  var text = JSON.stringify(obj);
  if (callback && /^[A-Za-z0-9_]+$/.test(callback)) {
    return ContentService.createTextOutput(callback + '(' + text + ')')
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService.createTextOutput(text)
    .setMimeType(ContentService.MimeType.JSON);
}
