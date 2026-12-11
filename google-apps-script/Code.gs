/**
 * 天水圍婦聯・安老服務記錄及日程系統 — Google Apps Script 後端
 *
 * 使用方法：
 * 1. 建立一個新的 Google 試算表（Google Sheet）
 * 2. 點選上方選單「擴充功能」→「Apps Script」
 * 3. 清空原本程式碼，貼上整份檔案並儲存
 * 4. 點選右上角「部署」→「新增部署作業」→ 類型選「網頁應用程式」
 *    - 執行身分：我
 *    - 誰可以存取：所有人
 * 5. 複製產生的 Web App 網址，貼到網站的「總表設定」即可！
 */

const DEFAULT_PIN = '1234'; // 可在試算表 Settings 分頁直接修改

function getOrCreateSheet(ss, name, headers) {
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    if (headers && headers.length > 0) {
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
      sheet.setFrozenRows(1);
    }
  }
  return sheet;
}

function initSheets() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const actSheet = getOrCreateSheet(ss, 'Activities', ['id', 'completionMonth', 'staff', 'title', 'date', 'status', 'json']);
  const lvSheet = getOrCreateSheet(ss, 'Leaves', ['id', 'staff', 'leaveType', 'startDate', 'endDate', 'json']);
  const setSheet = getOrCreateSheet(ss, 'Settings', ['key', 'value']);

  if (setSheet.getLastRow() < 2) {
    setSheet.appendRow(['team_pin', DEFAULT_PIN]);
    setSheet.appendRow(['staff_list', 'S,H,T,F']);
  }
  return { ss, actSheet, lvSheet, setSheet };
}

function getSetting(setSheet, key, fallback) {
  const rows = setSheet.getDataRange().getValues();
  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][0]) === key) {
      return String(rows[i][1]);
    }
  }
  return fallback;
}

function setSetting(setSheet, key, value) {
  const rows = setSheet.getDataRange().getValues();
  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][0]) === key) {
      setSheet.getRange(i + 1, 2).setValue(value);
      return;
    }
  }
  setSheet.appendRow([key, value]);
}

function readJsonRows(sheet, jsonColIndex) {
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];
  const rows = sheet.getRange(2, 1, lastRow - 1, jsonColIndex).getValues();
  const list = [];
  for (let i = 0; i < rows.length; i++) {
    const raw = rows[i][jsonColIndex - 1];
    if (raw) {
      try {
        list.push(JSON.parse(raw));
      } catch (e) {}
    }
  }
  return list;
}

function upsertRow(sheet, id, rowValues) {
  const lastRow = sheet.getLastRow();
  if (lastRow >= 2) {
    const ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
    for (let i = 0; i < ids.length; i++) {
      if (String(ids[i][0]) === String(id)) {
        sheet.getRange(i + 2, 1, 1, rowValues.length).setValues([rowValues]);
        return;
      }
    }
  }
  sheet.appendRow(rowValues);
}

function deleteRowById(sheet, id) {
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return;
  const ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
  for (let i = ids.length - 1; i >= 0; i--) {
    if (String(ids[i][0]) === String(id)) {
      sheet.deleteRow(i + 2);
      return;
    }
  }
}

function jsonResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents || '{}');
    const action = body.action || '';
    const pin = String(body.pin || '');
    const payload = body.payload || {};

    const { actSheet, lvSheet, setSheet } = initSheets();
    const expectedPin = getSetting(setSheet, 'team_pin', DEFAULT_PIN);

    if (action === 'ping') {
      return jsonResponse({ ok: true, message: 'pong' });
    }

    if (pin !== expectedPin) {
      return jsonResponse({ ok: false, error: '團隊存取碼 (Team PIN) 不正確' });
    }

    if (action === 'verifyPin') {
      return jsonResponse({ ok: true });
    }

    if (action === 'getAll') {
      const activities = readJsonRows(actSheet, 7);
      const leaves = readJsonRows(lvSheet, 6);
      const staffStr = getSetting(setSheet, 'staff_list', 'S,H,T,F');
      const staffList = staffStr
        .split(',')
        .map(function (s) {
          return s.trim();
        })
        .filter(Boolean);
      var customOptions = {};
      try {
        customOptions = JSON.parse(getSetting(setSheet, 'custom_options', '{}'));
      } catch (e) {}
      return jsonResponse({
        ok: true,
        activities: activities,
        leaves: leaves,
        staffList: staffList,
        customOptions: customOptions,
      });
    }

    if (action === 'upsertActivity') {
      upsertRow(actSheet, payload.id, [
        payload.id,
        payload.completionMonth || '',
        payload.staff || '',
        payload.title || '',
        payload.date || '',
        payload.status || '',
        JSON.stringify(payload),
      ]);
      return jsonResponse({ ok: true });
    }

    if (action === 'deleteActivity') {
      deleteRowById(actSheet, payload.id);
      return jsonResponse({ ok: true });
    }

    if (action === 'upsertLeave') {
      upsertRow(lvSheet, payload.id, [
        payload.id,
        payload.staff || '',
        payload.leaveType || '',
        payload.startDate || '',
        payload.endDate || '',
        JSON.stringify(payload),
      ]);
      return jsonResponse({ ok: true });
    }

    if (action === 'deleteLeave') {
      deleteRowById(lvSheet, payload.id);
      return jsonResponse({ ok: true });
    }

    if (action === 'bulkUpload') {
      const acts = Array.isArray(payload.activities) ? payload.activities : [];
      for (var i = 0; i < acts.length; i++) {
        var a = acts[i];
        upsertRow(actSheet, a.id, [
          a.id,
          a.completionMonth || '',
          a.staff || '',
          a.title || '',
          a.date || '',
          a.status || '',
          JSON.stringify(a),
        ]);
      }
      const lvs = Array.isArray(payload.leaves) ? payload.leaves : [];
      for (var j = 0; j < lvs.length; j++) {
        var lv = lvs[j];
        upsertRow(lvSheet, lv.id, [
          lv.id,
          lv.staff || '',
          lv.leaveType || '',
          lv.startDate || '',
          lv.endDate || '',
          JSON.stringify(lv),
        ]);
      }
      return jsonResponse({ ok: true, uploadedActivities: acts.length, uploadedLeaves: lvs.length });
    }

    if (action === 'saveSettings') {
      if (Array.isArray(payload.staffList)) {
        setSetting(setSheet, 'staff_list', payload.staffList.join(','));
      }
      if (payload.customOptions) {
        setSetting(setSheet, 'custom_options', JSON.stringify(payload.customOptions));
      }
      return jsonResponse({ ok: true });
    }

    return jsonResponse({ ok: false, error: '未知操作：' + action });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err) });
  }
}
