import ExcelJS from 'exceljs';
import {
  TARGET_GROUPS,
  JCC_CATEGORIES,
  FUNDS,
  ACTIVITY_FORMATS,
  ACTIVITY_STATUSES,
} from '../constants/schema.js';

function cellToString(val) {
  if (val === null || val === undefined) return '';
  if (typeof val === 'object') {
    if (val.richText) return val.richText.map((r) => r.text).join('').trim();
    if (val.result !== undefined) return String(val.result).trim();
    if (val.text !== undefined) return String(val.text).trim();
  }
  return String(val).trim();
}

function isChecked(val) {
  const s = cellToString(val);
  return s === '1' || s === '✓' || s === '✔' || s.toLowerCase() === 'true';
}

function extractReportMonth(ws) {
  const raw = cellToString(ws.getCell('AG3').value);
  const m = raw.match(/(\d{4})\s*年\s*(\d{1,2})\s*月/);
  if (m) {
    return `${m[1]}-${String(parseInt(m[2], 10)).padStart(2, '0')}`;
  }
  return new Date().toISOString().slice(0, 7);
}

function getLastDayOfMonth(monthStr) {
  const [y, m] = monthStr.split('-').map(Number);
  const lastDay = new Date(y, m, 0).getDate();
  return `${y}-${String(m).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
}

function extractDateAndTimeFromTitle(title, fallbackMonth) {
  const [fbYear] = fallbackMonth.split('-');
  // 預設無指定日期的月度匯總（如「接送（10月2026年）」）只顯示在該月最後一日
  let date = getLastDayOfMonth(fallbackMonth);
  let endDate = date;
  let specificDates = [];
  let startTime = '';
  let endTime = '';

  // 1. 嘗試擷取時間例如 11:30-13:00 或 09:30 - 11:30
  const timeMatch = title.match(/(\d{1,2}:\d{2})\s*[-–~]\s*(\d{1,2}:\d{2})/);
  if (timeMatch) {
    startTime = timeMatch[1].padStart(5, '0');
    endTime = timeMatch[2].padStart(5, '0');
  }

  // 2. 嘗試擷取中文日期例如 9月16日 或 8月15日(六)和8月22日
  const cnMatches = [...title.matchAll(/(\d{1,2})月(\d{1,2})日/g)];
  if (cnMatches.length > 0) {
    const parsed = cnMatches.map(
      (m) => `${fbYear}-${String(parseInt(m[1], 10)).padStart(2, '0')}-${String(parseInt(m[2], 10)).padStart(2, '0')}`
    );
    const unique = [...new Set(parsed)].sort();
    date = unique[0];
    endDate = unique[unique.length - 1];
    if (unique.length > 1) specificDates = unique;
    return { date, endDate, specificDates, startTime, endTime };
  }

  // 3. 嘗試擷取斜線日期例如 10/10、17/10、24/10、31/10 或 19/9/26
  const slashMatches = [...title.matchAll(/(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?/g)];
  if (slashMatches.length > 0) {
    const parseSlash = (match) => {
      const d = String(parseInt(match[1], 10)).padStart(2, '0');
      const mo = String(parseInt(match[2], 10)).padStart(2, '0');
      let y = fbYear;
      if (match[3]) {
        y = match[3].length === 2 ? `20${match[3]}` : match[3];
      }
      return `${y}-${mo}-${d}`;
    };
    const unique = [...new Set(slashMatches.map(parseSlash))].sort();
    date = unique[0];
    endDate = unique[unique.length - 1];
    if (unique.length > 1) specificDates = unique;
    return { date, endDate, specificDates, startTime, endTime };
  }

  return { date, endDate, specificDates, startTime, endTime };
}

/**
 * 解析標準天水圍婦聯安老服務 Excel 總表 (.xlsx)，轉換為系統活動記錄陣列
 */
export async function importMasterExcelFile(file) {
  const buffer = await file.arrayBuffer();
  return importMasterExcelBuffer(buffer);
}

export async function importMasterExcelBuffer(buffer) {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buffer);

  const ws = wb.getWorksheet('1ST') || wb.worksheets[0];
  if (!ws) throw new Error('找不到有效的工作表');

  const reportMonth = extractReportMonth(ws);
  const imported = [];
  const staffSet = new Set();

  for (let r = 17; r <= ws.rowCount; r++) {
    const staff = cellToString(ws.getCell(`B${r}`).value);
    const title = cellToString(ws.getCell(`C${r}`).value);
    if (!staff && !title) continue;
    if (staff) staffSet.add(staff);

    const targets = TARGET_GROUPS.filter((t) => isChecked(ws.getCell(`${t.col}${r}`).value)).map(
      (t) => t.key
    );
    const categories = JCC_CATEGORIES.filter((c) => isChecked(ws.getCell(`${c.col}${r}`).value)).map(
      (c) => c.key
    );
    const funds = FUNDS.filter((f) => isChecked(ws.getCell(`${f.col}${r}`).value)).map((f) => f.key);

    const fmtObj = ACTIVITY_FORMATS.find((fmt) => isChecked(ws.getCell(`${fmt.col}${r}`).value));
    const stObj = ACTIVITY_STATUSES.find((st) => isChecked(ws.getCell(`${st.col}${r}`).value));

    const { date, endDate, specificDates, startTime, endTime } = extractDateAndTimeFromTitle(title, reportMonth);

    imported.push({
      id: `imp-${reportMonth}-${r}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      staff: staff || '未指定',
      title,
      date,
      endDate,
      specificDates,
      startTime,
      endTime,
      targets,
      categories,
      funds,
      format: fmtObj ? fmtObj.key : 'activity',
      status: stObj ? stObj.key : 'completed',
      completionMonth: reportMonth,
      sessions: Number(cellToString(ws.getCell(`AO${r}`).value)) || 0,
      attendees: Number(cellToString(ws.getCell(`AP${r}`).value)) || 0,
      attendanceCount: Number(cellToString(ws.getCell(`AQ${r}`).value)) || 0,
      volunteersPlan: Number(cellToString(ws.getCell(`AR${r}`).value)) || 0,
      volunteersCount: Number(cellToString(ws.getCell(`AS${r}`).value)) || 0,
      showOnCalendar: true,
      notes: '',
      updatedAt: new Date().toISOString(),
    });
  }

  return {
    reportMonth,
    activities: imported,
    discoveredStaff: [...staffSet],
  };
}
