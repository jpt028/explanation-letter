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
var ROSTER_SHEET = 'Roster';
var SETTINGS_SHEET = 'Settings';
var ADMIN_PASSWORD = 'CHANGE_THIS_PASSWORD';

var SUBMISSION_HEADERS = [
  'Timestamp', 'Email', 'Name', 'Staff No.', 'Shift', 'Subject',
  'Data Integrity Error Description', 'Explanation', 'Staff Signature',
  'Supervisor Comments', 'Supervisor Signature', 'Manager Signature',
  'ID', 'Reviewed At', 'Link ID', 'Counter Assignment',
  'Area Supervisor', 'DO/DM'
];

var ROSTER_HEADERS = [
  'Staff No.', 'Name', 'Shift', 'Link ID', 'Uploaded At',
  'Data Integrity Error Description'
];

function doGet(e) {
  var params = e && e.parameter ? e.parameter : {};
  var callback = params.callback || '';
  var action = params.action || '';
  var result;

  if (action === 'list') {
    if (!isAdmin(params.password)) {
      result = { ok: false, error: 'Incorrect password.' };
    } else {
      result = { ok: true, rows: readRows() };
    }
  } else if (action === 'roster') {
    if (!isAdmin(params.password)) {
      result = { ok: false, error: 'Incorrect password.' };
    } else {
      result = { ok: true, rows: readRoster() };
    }
  } else if (action === 'lookup') {
    result = lookupStaff(params.id || '', params.staff || '');
  } else if (action === 'settings') {
    result = {
      ok: true,
      subject: readSetting('Default Subject'),
      counters: readNameList('Counter Assignments'),
      supervisors: readNameList('Area Supervisors'),
      dodms: readNameList('DO/DM Names'),
      rosterDescriptions: true
    };
  } else if (action === 'clearAll') {
    if (!isAdmin(params.password)) {
      result = { ok: false, error: 'Incorrect password.' };
    } else {
      result = clearAllData();
    }
  } else if (action === 'backups') {
    if (!isAdmin(params.password)) {
      result = { ok: false, error: 'Incorrect password.' };
    } else {
      result = listBackups();
    }
  } else if (action === 'restore') {
    if (!isAdmin(params.password)) {
      result = { ok: false, error: 'Incorrect password.' };
    } else {
      result = restoreBackup(params.name || '');
    }
  } else {
    result = { ok: true, message: 'Explanation Letter endpoint is active.' };
  }

  return jsonp(result, callback);
}

function doPost(e) {
  try {
    var payload = JSON.parse(e.postData.contents);

    if (payload.action === 'uploadRoster') {
      if (payload.password !== ADMIN_PASSWORD) {
        return output({ ok: false, error: 'Incorrect password.' });
      }
      return uploadRoster(payload.rows || []);
    }

    if (payload.action === 'saveSettings') {
      if (payload.password !== ADMIN_PASSWORD) {
        return output({ ok: false, error: 'Incorrect password.' });
      }
      if (payload.subject !== undefined && payload.subject !== null) {
        saveSetting('Default Subject', String(payload.subject).trim());
      }
      if (payload.counters !== undefined && payload.counters !== null) {
        saveSetting('Counter Assignments', cleanNameList(payload.counters).join('\n'));
      }
      if (payload.supervisors !== undefined && payload.supervisors !== null) {
        saveSetting('Area Supervisors', cleanNameList(payload.supervisors).join('\n'));
      }
      if (payload.dodms !== undefined && payload.dodms !== null) {
        saveSetting('DO/DM Names', cleanNameList(payload.dodms).join('\n'));
      }
      return output({
        ok: true,
        subject: readSetting('Default Subject'),
        counters: readNameList('Counter Assignments'),
        supervisors: readNameList('Area Supervisors'),
        dodms: readNameList('DO/DM Names')
      });
    }

    if (payload.action === 'saveRosterDataIntegrity') {
      if (payload.password !== ADMIN_PASSWORD) {
        return output({ ok: false, error: 'Incorrect password.' });
      }
      var roster = ensureRosterSheet();
      var rosterLast = roster.getLastRow();
      for (var rr = 2; rr <= rosterLast; rr++) {
        if (String(roster.getRange(rr, 4).getValue()) === String(payload.id || '')) {
          roster.getRange(rr, 6).setValue(String(payload.dataIntegrity || ''));
          return output({ ok: true, id: payload.id });
        }
      }
      return output({ ok: false, error: 'Staff member not found.' });
    }

    var sheet = ensureSheet();

    if (payload.action === 'delete') {
      if (payload.password !== ADMIN_PASSWORD) {
        return output({ ok: false, error: 'Incorrect password.' });
      }
      var lastRow = sheet.getLastRow();
      for (var d = lastRow; d >= 2; d--) {
        if (String(sheet.getRange(d, 13).getValue()) === String(payload.id || '')) {
          sheet.deleteRow(d);
          return output({ ok: true, id: payload.id });
        }
      }
      return output({ ok: false, error: 'Submission not found.' });
    }

    if (payload.action === 'update') {
      var last = sheet.getLastRow();
      for (var r = 2; r <= last; r++) {
        if (String(sheet.getRange(r, 13).getValue()) === String(payload.id || '')) {
          sheet.getRange(r, 10).setValue(payload.comments || '');
          if (payload.supervisorSignature) {
            sheet.getRange(r, 11).setValue(payload.supervisorSignature);
          }
          if (payload.managerSignature) {
            sheet.getRange(r, 12).setValue(payload.managerSignature);
          }
          if (payload.clearSupervisorSignature) {
            sheet.getRange(r, 11).setValue('');
          }
          if (payload.clearManagerSignature) {
            sheet.getRange(r, 12).setValue('');
          }
          if (typeof payload.areaSupervisor === 'string') {
            sheet.getRange(r, 17).setValue(payload.areaSupervisor);
          }
          if (typeof payload.doDm === 'string') {
            sheet.getRange(r, 18).setValue(payload.doDm);
          }
          sheet.getRange(r, 14).setValue(new Date());
          return output({ ok: true, id: payload.id });
        }
      }
      return output({ ok: false, error: 'Submission not found.' });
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
      id,
      '',
      payload.linkId || '',
      payload.counter || '',
      payload.areaSupervisor || '',
      payload.doDm || ''
    ]);
    return output({ ok: true, id: id });
  } catch (err) {
    return output({ ok: false, error: String(err) });
  }
}

function isAdmin(password) {
  return password === ADMIN_PASSWORD;
}

function ensureSheet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) sheet = ss.insertSheet(SHEET_NAME);
  var lastColumn = Math.max(sheet.getLastColumn(), SUBMISSION_HEADERS.length);
  for (var c = 1; c <= SUBMISSION_HEADERS.length; c++) {
    if (sheet.getRange(1, c).getValue() === '') {
      sheet.getRange(1, c).setValue(SUBMISSION_HEADERS[c - 1]);
    }
  }
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, SUBMISSION_HEADERS.length).setValues([SUBMISSION_HEADERS]);
  }
  return sheet;
}

function ensureRosterSheet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(ROSTER_SHEET);
  if (!sheet) sheet = ss.insertSheet(ROSTER_SHEET);
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, ROSTER_HEADERS.length).setValues([ROSTER_HEADERS]);
  } else {
    for (var c = 1; c <= ROSTER_HEADERS.length; c++) {
      if (sheet.getRange(1, c).getValue() === '') {
        sheet.getRange(1, c).setValue(ROSTER_HEADERS[c - 1]);
      }
    }
  }
  return sheet;
}

function ensureSettingsSheet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SETTINGS_SHEET);
  if (!sheet) sheet = ss.insertSheet(SETTINGS_SHEET);
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, 2).setValues([['Key', 'Value']]);
  }
  return sheet;
}

function readSetting(key) {
  var sheet = ensureSettingsSheet();
  var last = sheet.getLastRow();
  for (var r = 2; r <= last; r++) {
    if (String(sheet.getRange(r, 1).getValue()) === key) {
      return String(sheet.getRange(r, 2).getValue());
    }
  }
  return '';
}

function saveSetting(key, value) {
  var sheet = ensureSettingsSheet();
  var last = sheet.getLastRow();
  for (var r = 2; r <= last; r++) {
    if (String(sheet.getRange(r, 1).getValue()) === key) {
      sheet.getRange(r, 2).setValue(value);
      return;
    }
  }
  sheet.appendRow([key, value]);
}

function cleanNameList(text) {
  var source = Array.isArray(text) ? text.join('\n') : String(text || '');
  var lines = source.split(/\r?\n/);
  var names = [];
  for (var i = 0; i < lines.length; i++) {
    var name = String(lines[i]).trim();
    if (!name) continue;
    if (names.indexOf(name) !== -1) continue;
    names.push(name);
  }
  return names;
}

function readNameList(key) {
  return cleanNameList(readSetting(key));
}

function uploadRoster(rows) {
  var sheet = ensureRosterSheet();
  var existing = {};
  if (sheet.getLastRow() > 1) {
    var oldValues = sheet.getRange(2, 1, sheet.getLastRow() - 1, ROSTER_HEADERS.length).getValues();
    for (var e = 0; e < oldValues.length; e++) {
      var oldKey = String(oldValues[e][0] || '').trim();
      if (oldKey) {
        existing[oldKey] = {
          id: String(oldValues[e][3] || ''),
          dataIntegrity: String(oldValues[e][5] || '')
        };
      }
    }
    sheet.getRange(2, 1, sheet.getLastRow() - 1, ROSTER_HEADERS.length).clearContent();
  }
  var outputRows = [];
  for (var i = 0; i < rows.length; i++) {
    var row = rows[i];
    var staff = String(row.staff || '').trim();
    var name = String(row.name || '').trim();
    var shift = String(row.shift || '').trim();
    if (!staff && !name && !shift) continue;
    var previous = existing[staff] || null;
    var dataIntegrity = String(row.dataIntegrity || '').trim();
    if (!dataIntegrity && previous) dataIntegrity = previous.dataIntegrity;
    outputRows.push([
      staff,
      name,
      shift,
      previous ? previous.id : String(row.id || Utilities.getUuid()),
      new Date(),
      dataIntegrity
    ]);
  }
  if (outputRows.length > 0) {
    sheet.getRange(2, 1, outputRows.length, ROSTER_HEADERS.length).setValues(outputRows);
  }
  return output({ ok: true, count: outputRows.length });
}

function looksLikeUuid(value) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(value || '').trim());
}

function readRows() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet || sheet.getLastRow() < 2) return [];
  var range = sheet.getRange(2, 1, sheet.getLastRow() - 1, SUBMISSION_HEADERS.length);
  // The EL and RTW apps share one spreadsheet. Only return rows that have an
  // explanation-letter UUID in the ID column (RTW rows carry a file name there).
  return range.getValues().filter(function (row) {
    return looksLikeUuid(row[12]);
  }).map(function (row) {
    return row.map(function (cell) {
      return cell instanceof Date ? cell.toISOString() : cell;
    });
  });
}

function readRoster() {
  var sheet = ensureRosterSheet();
  if (sheet.getLastRow() < 2) return [];
  var range = sheet.getRange(2, 1, sheet.getLastRow() - 1, ROSTER_HEADERS.length);
  return range.getValues().map(function (row) {
    return row.map(function (cell) {
      return cell instanceof Date ? cell.toISOString() : cell;
    });
  });
}

function isExplanationRow(row) {
  // The EL and RTW apps share one spreadsheet. Explanation letters carry a UUID
  // in the ID column; RTW rows must be left alone.
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(row[12] || '').trim());
}

function clearAllData() {
  var sheet = ensureSheet();
  var lastRow = sheet.getLastRow();
  var backupRows = [];
  var keptRows = [];

  if (lastRow > 1) {
    var values = sheet.getRange(2, 1, lastRow - 1, SUBMISSION_HEADERS.length).getValues();
    for (var i = 0; i < values.length; i++) {
      if (isExplanationRow(values[i])) backupRows.push(values[i]);
      else keptRows.push(values[i]);
    }
  }

  // Back up first, so a failed copy leaves the sheet untouched.
  var backupName = '';
  if (backupRows.length) {
    var stamp = Utilities.formatDate(new Date(), Session.getScriptTimeZone() || 'GMT', 'yyyy-MM-dd HH-mm-ss');
    var baseName = 'Backup ' + stamp;
    backupName = baseName;
    for (var attempt = 2; sheet.getParent().getSheetByName(backupName); attempt++) {
      backupName = baseName + ' (' + attempt + ')';
    }
    var copy = sheet.getParent().insertSheet();
    copy.setName(backupName);
    copy.getRange(1, 1, 1, SUBMISSION_HEADERS.length).setValues([SUBMISSION_HEADERS]);
    copy.getRange(2, 1, backupRows.length, SUBMISSION_HEADERS.length).setValues(backupRows);

    var dataRange = sheet.getRange(2, 1, lastRow - 1, SUBMISSION_HEADERS.length);
    dataRange.clearContent();
    if (keptRows.length) {
      sheet.getRange(2, 1, keptRows.length, SUBMISSION_HEADERS.length).setValues(keptRows);
    }
  }

  var rosterCleared = 0;
  var roster = ensureRosterSheet();
  if (roster.getLastRow() > 1) {
    rosterCleared = roster.getLastRow() - 1;
    roster.getRange(2, 6, rosterCleared, 1).clearContent();
  }

  return { ok: true, removed: backupRows.length, rosterCleared: rosterCleared, backupSheet: backupName };
}

function listBackups() {
  var sheets = SpreadsheetApp.getActiveSpreadsheet().getSheets();
  var backups = [];
  for (var i = 0; i < sheets.length; i++) {
    var name = sheets[i].getName();
    if (name.indexOf('Backup ') !== 0) continue;
    backups.push({ name: name, rows: Math.max(0, sheets[i].getLastRow() - 1) });
  }
  backups.sort(function (a, b) { return a.name < b.name ? 1 : -1; });
  return { ok: true, backups: backups };
}

function restoreBackup(name) {
  var wanted = String(name || '').trim();
  if (wanted.indexOf('Backup ') !== 0) {
    return { ok: false, error: 'Unknown backup tab.' };
  }
  var spread = SpreadsheetApp.getActiveSpreadsheet();
  var backup = spread.getSheetByName(wanted);
  if (!backup) {
    return { ok: false, error: 'That backup tab no longer exists.' };
  }
  var sheet = ensureSheet();
  var lastRow = backup.getLastRow();
  if (lastRow < 2) {
    return { ok: true, restored: 0, skipped: 0, backup: wanted };
  }
  var rows = backup.getRange(2, 1, lastRow - 1, SUBMISSION_HEADERS.length).getValues();

  // Skip letters that are already in the list, so restoring twice is safe.
  var existing = {};
  var subLast = sheet.getLastRow();
  if (subLast > 1) {
    var ids = sheet.getRange(2, 13, subLast - 1, 1).getValues();
    for (var i = 0; i < ids.length; i++) {
      existing[String(ids[i][0]).trim()] = true;
    }
  }

  var toAdd = [];
  var skipped = 0;
  for (var r = 0; r < rows.length; r++) {
    var row = rows[r];
    var id = String(row[12] || '').trim();
    if (!isExplanationRow(row) || !id || existing[id]) {
      skipped++;
      continue;
    }
    existing[id] = true;
    toAdd.push(row);
  }

  if (toAdd.length) {
    sheet.getRange(sheet.getLastRow() + 1, 1, toAdd.length, SUBMISSION_HEADERS.length).setValues(toAdd);
  }

  // The clear also blanked the roster descriptions; refill only empty cells.
  var rosterFilled = 0;
  if (toAdd.length) {
    var roster = ensureRosterSheet();
    var rosterLast = roster.getLastRow();
    if (rosterLast > 1) {
      var rosterRows = roster.getRange(2, 1, rosterLast - 1, 6).getValues();
      var byStaff = {};
      for (var k = 0; k < rosterRows.length; k++) {
        byStaff[String(rosterRows[k][0] || '').trim()] = k;
      }
      for (var t = 0; t < toAdd.length; t++) {
        var staff = String(toAdd[t][3] || '').trim();
        var desc = toAdd[t][6];
        if (!staff || !String(desc || '').trim()) continue;
        var at = byStaff[staff];
        if (at === undefined || String(rosterRows[at][5] || '').trim()) continue;
        roster.getRange(at + 2, 6).setValue(desc);
        rosterFilled++;
      }
    }
  }

  return { ok: true, restored: toAdd.length, skipped: skipped, rosterFilled: rosterFilled, backup: wanted };
}

function lookupStaff(id, staff) {
  var sheet = ensureRosterSheet();
  if (sheet.getLastRow() < 2) {
    return { ok: false, error: 'No roster uploaded yet.' };
  }
  var values = sheet.getRange(2, 1, sheet.getLastRow() - 1, ROSTER_HEADERS.length).getValues();
  var key = String(id || '');
  var staffKey = String(staff || '').trim();
  for (var i = 0; i < values.length; i++) {
    var row = values[i];
    var match = false;
    if (key && String(row[3]) === key) match = true;
    if (!match && staffKey && String(row[0]).trim() === staffKey) match = true;
    if (match) {
      return {
        ok: true,
        staff: String(row[0]),
        name: String(row[1]),
        shift: String(row[2]),
        id: String(row[3]),
        subject: readSetting('Default Subject'),
        dataIntegrity: String(row[5] || '')
      };
    }
  }
  return { ok: false, error: 'Staff number not found in roster.' };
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
