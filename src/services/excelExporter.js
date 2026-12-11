import ExcelJS from 'exceljs';
import {
  EXCEL_FILLS,
  ACTIVITY_STATUSES,
  getAllTargets,
  getAllCategories,
  getAllFunds,
  getAllFormats,
} from '../constants/schema.js';

const THIN_BORDER = {
  top: { style: 'thin', color: { argb: 'FF333333' } },
  left: { style: 'thin', color: { argb: 'FF333333' } },
  bottom: { style: 'thin', color: { argb: 'FF333333' } },
  right: { style: 'thin', color: { argb: 'FF333333' } },
};

function makeFill(argb) {
  return {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb },
  };
}

function colToLetter(colNum) {
  let letter = '';
  let n = colNum;
  while (n > 0) {
    const rem = (n - 1) % 26;
    letter = String.fromCharCode(65 + rem) + letter;
    n = Math.floor((n - 1) / 26);
  }
  return letter;
}

function formatMonthLabel(monthStr) {
  if (!monthStr || !monthStr.includes('-')) return '月度報表';
  const [y, m] = monthStr.split('-');
  return `${y}年${parseInt(m, 10)}月報表`;
}

function formatDatePrefix(dateStr, startTime, endTime) {
  const parts = (dateStr || '').split('-');
  if (parts.length !== 3) return '';
  const m = parseInt(parts[1], 10);
  const d = parseInt(parts[2], 10);
  const timePart = startTime && endTime ? ` ${startTime}-${endTime}` : startTime ? ` ${startTime}` : '';
  return `${m}月${d}日${timePart} `;
}

/**
 * 將已勾選「按日期拆成獨立行」或已填分日報數的多日活動，展開為逐日獨立列
 */
export function expandActivitiesForExport(activities) {
  const rows = [];
  for (const act of activities) {
    const dates = Array.isArray(act.specificDates) ? act.specificDates : [];
    const hasDateStats =
      act.dateStats &&
      typeof act.dateStats === 'object' &&
      dates.some((d) => act.dateStats[d] && (Number(act.dateStats[d].attendees) > 0 || Number(act.dateStats[d].volunteers) > 0));

    const shouldSplit = dates.length > 1 && (act.splitRowsOnExport === true || (act.splitRowsOnExport !== false && hasDateStats));

    if (shouldSplit) {
      dates.forEach((ds) => {
        const dsStat = act.dateStats?.[ds] || {};
        const dayAtt =
          dsStat.attendees !== undefined && dsStat.attendees !== ''
            ? Number(dsStat.attendees) || 0
            : Number(act.attendees) || 0;
        const dayVol =
          dsStat.volunteers !== undefined && dsStat.volunteers !== ''
            ? Number(dsStat.volunteers) || 0
            : Number(act.volunteersCount) || 0;
        const prefix = formatDatePrefix(ds, act.startTime, act.endTime);
        rows.push({
          ...act,
          id: `${act.id}__${ds}`,
          date: ds,
          title: `${prefix}${act.title || ''}`,
          sessions: 1,
          attendees: dayAtt,
          attendanceCount: dayAtt,
          volunteersPlan: Number(act.volunteersPlan) || 0,
          volunteersCount: dayVol,
        });
      });
    } else {
      rows.push(act);
    }
  }
  return rows.sort((a, b) => (a.date || '').localeCompare(b.date || ''));
}

/**
 * 建立與天水圍婦聯安老服務總表 100% 格式一致的 ExcelJS Workbook
 * 若使用者有自訂新增「活動對象／活動類別／基金／活動形式」，會自動動態擴展對應合併表頭與欄位
 */
export async function buildMasterWorkbook(
  activities,
  monthStr,
  sheetTitle = '天水圍婦聯 安老服務 資料系統',
  settings = null
) {
  const targetsList = getAllTargets(settings);
  const categoriesList = getAllCategories(settings);
  const fundsList = getAllFunds(settings);
  const formatsList = getAllFormats(settings);
  const statusesList = ACTIVITY_STATUSES;

  // 動態計算各區段的精確欄位編號（沒有自訂項目時，與原本 A–AS 45 欄完全一致）
  let cursor = 4; // D = 4
  const targetStart = cursor;
  const targetCols = targetsList.map((item) => ({ ...item, colNum: cursor++, colLetter: '' }));
  const targetEnd = cursor - 1;

  const catStart = cursor;
  const catCols = categoriesList.map((item) => ({ ...item, colNum: cursor++, colLetter: '' }));
  const catEnd = cursor - 1;

  const fundStart = cursor;
  const fundCols = fundsList.map((item) => ({ ...item, colNum: cursor++, colLetter: '' }));
  const fundEnd = cursor - 1;

  const fmtStart = cursor;
  const fmtCols = formatsList.map((item) => ({ ...item, colNum: cursor++, colLetter: '' }));
  const fmtEnd = cursor - 1;

  const statusStart = cursor;
  const statusCols = statusesList.map((item) => ({ ...item, colNum: cursor++, colLetter: '' }));
  const statusEnd = cursor - 1;

  const statStart = cursor; // AO = 41 (when default)
  const statDefs = [
    { key: 'sessions', label: '活動總節數', colNum: cursor++ },
    { key: 'attendees', label: '出席總人數', colNum: cursor++ },
    { key: 'attendanceCount', label: '出席總人次', colNum: cursor++ },
    { key: 'volunteersPlan', label: '參與策劃的義工總人數', colNum: cursor++ },
    { key: 'volunteersCount', label: '出席義工總人次', colNum: cursor++ },
  ];
  const lastCol = cursor - 1; // AS = 45 (when default)
  const lastColLetter = colToLetter(lastCol);

  [...targetCols, ...catCols, ...fundCols, ...fmtCols, ...statusCols].forEach((c) => {
    c.colLetter = colToLetter(c.colNum);
  });

  const wb = new ExcelJS.Workbook();
  wb.creator = '天水圍婦聯安老服務資料系統';
  wb.created = new Date();

  const ws = wb.addWorksheet('1ST', {
    views: [{ state: 'frozen', xSplit: 3, ySplit: 16 }],
  });

  // 1. 欄寬設定
  ws.getColumn(1).width = 3;
  ws.getColumn(2).width = 8;
  ws.getColumn(3).width = 46;

  for (let colIdx = 4; colIdx <= statusEnd; colIdx++) {
    ws.getColumn(colIdx).width = 4.5;
  }
  for (let colIdx = statStart; colIdx <= lastCol; colIdx++) {
    ws.getColumn(colIdx).width = 6.5;
  }

  // 列高設定
  ws.getRow(1).height = 28;
  ws.getRow(2).height = 14;
  ws.getRow(3).height = 20;
  ws.getRow(4).height = 10;
  ws.getRow(5).height = 18;
  ws.getRow(6).height = 16;
  ws.getRow(7).height = 16;
  for (let r = 8; r <= 15; r++) {
    ws.getRow(r).height = 19;
  }
  ws.getRow(16).height = 18;

  // 2. 頂部標題與提示（Row 1–3）
  ws.mergeCells(`A1:${lastColLetter}1`);
  const titleCell = ws.getCell('A1');
  titleCell.value = sheetTitle;
  titleCell.font = { name: '微軟正黑體', size: 16, bold: true };
  titleCell.alignment = { horizontal: 'center', vertical: 'middle' };

  ws.mergeCells('A2:B2');
  ws.mergeCells(`${colToLetter(fundStart)}2:${colToLetter(Math.min(fundStart + 3, fundEnd))}2`);
  ws.mergeCells('A3:B3');

  const noticeCell = ws.getCell('C3');
  noticeCell.value = '(須於每月7日前呈交上一個月份的數字)';
  noticeCell.font = { name: '微軟正黑體', size: 10, bold: true, color: { argb: 'FFB91C1C' } };
  noticeCell.alignment = { horizontal: 'left', vertical: 'middle' };

  const monthMergeStart = colToLetter(Math.max(lastCol - 12, fundStart));
  ws.mergeCells(`${monthMergeStart}3:${lastColLetter}3`);
  const monthCell = ws.getCell(`${monthMergeStart}3`);
  monthCell.value = formatMonthLabel(monthStr);
  monthCell.font = { name: '微軟正黑體', size: 13, bold: true };
  monthCell.alignment = { horizontal: 'right', vertical: 'middle' };

  // 3. 大類表頭合併（Row 5–16）
  const groupHeaders = [
    { range: 'B5:B15', text: '同工', fill: EXCEL_FILLS.YELLOW, vertical: false },
    { range: 'C5:C15', text: '活動名稱', fill: EXCEL_FILLS.YELLOW, vertical: false },
    { range: `${colToLetter(targetStart)}5:${colToLetter(targetEnd)}7`, text: '活動對象', fill: EXCEL_FILLS.YELLOW, vertical: false },
    { range: `${colToLetter(catStart)}5:${colToLetter(catEnd)}7`, text: '活動類別\n(樂載耆蹤適用)', fill: EXCEL_FILLS.GREEN, vertical: false },
    { range: `${colToLetter(fundStart)}5:${colToLetter(fundEnd)}7`, text: '基金', fill: EXCEL_FILLS.YELLOW, vertical: false },
    { range: `${colToLetter(fmtStart)}5:${colToLetter(fmtEnd)}7`, text: '活動\n形式', fill: EXCEL_FILLS.YELLOW, vertical: false },
    { range: `${colToLetter(statusStart)}5:${colToLetter(statusEnd)}7`, text: '活動\n狀況', fill: EXCEL_FILLS.YELLOW, vertical: false },
    ...statDefs.map((sd) => ({
      range: `${colToLetter(sd.colNum)}5:${colToLetter(sd.colNum)}16`,
      text: sd.label,
      fill: EXCEL_FILLS.YELLOW,
      vertical: true,
    })),
  ];

  for (const h of groupHeaders) {
    ws.mergeCells(h.range);
    const startCellAddr = h.range.split(':')[0];
    const cell = ws.getCell(startCellAddr);
    cell.value = h.text;
    cell.fill = makeFill(h.fill);
    cell.font = { name: '微軟正黑體', size: 10, bold: true };
    cell.alignment = {
      horizontal: 'center',
      vertical: 'middle',
      wrapText: true,
      ...(h.vertical ? { textRotation: 'vertical' } : {}),
    };
  }

  // 4. 細項表頭合併（Row 8–15，直排文字 + 對應色碼）
  const subHeaders = [
    ...targetCols.map((t) => ({ colLetter: t.colLetter, label: t.label, fill: t.fill || EXCEL_FILLS.YELLOW })),
    ...catCols.map((c) => ({ colLetter: c.colLetter, label: c.label, fill: c.fill || EXCEL_FILLS.YELLOW })),
    ...fundCols.map((f) => ({ colLetter: f.colLetter, label: f.label, fill: f.fill || EXCEL_FILLS.YELLOW })),
    ...fmtCols.map((fmt) => ({ colLetter: fmt.colLetter, label: fmt.label, fill: EXCEL_FILLS.YELLOW })),
    ...statusCols.map((st) => ({ colLetter: st.colLetter, label: st.label, fill: EXCEL_FILLS.YELLOW })),
  ];

  for (const sub of subHeaders) {
    ws.mergeCells(`${sub.colLetter}8:${sub.colLetter}15`);
    const cell = ws.getCell(`${sub.colLetter}8`);
    cell.value = sub.label;
    cell.fill = makeFill(sub.fill);
    cell.font = { name: '微軟正黑體', size: 9, bold: false };
    cell.alignment = {
      horizontal: 'center',
      vertical: 'middle',
      wrapText: true,
      textRotation: 'vertical',
    };
  }

  // 為表頭區域 B5:lastCol16 全部補上細邊框
  for (let r = 5; r <= 16; r++) {
    for (let c = 2; c <= lastCol; c++) {
      ws.getCell(r, c).border = THIN_BORDER;
    }
  }

  // 自動篩選（預設 D16:AK16）
  ws.autoFilter = `D16:${colToLetter(fmtStart + 1)}16`;

  // 5. 寫入活動資料列（Row 17 起，支援多日活動按日期拆成獨立行）
  const sorted = expandActivitiesForExport(activities);

  sorted.forEach((act, idx) => {
    const rowNum = 17 + idx;
    const row = ws.getRow(rowNum);
    row.height = 22;

    ws.getCell(rowNum, 2).value = act.staff || '';
    ws.getCell(rowNum, 3).value = act.title || '';

    const targets = new Set(act.targets || []);
    for (const t of targetCols) {
      if (targets.has(t.key)) ws.getCell(rowNum, t.colNum).value = 1;
    }

    const categories = new Set(act.categories || []);
    for (const c of catCols) {
      if (categories.has(c.key)) ws.getCell(rowNum, c.colNum).value = 1;
    }

    const funds = new Set(act.funds || []);
    for (const f of fundCols) {
      if (funds.has(f.key)) ws.getCell(rowNum, f.colNum).value = 1;
    }

    const fmtObj = fmtCols.find((x) => x.key === act.format);
    if (fmtObj) ws.getCell(rowNum, fmtObj.colNum).value = 1;

    const stObj = statusCols.find((x) => x.key === act.status);
    if (stObj) ws.getCell(rowNum, stObj.colNum).value = 1;

    for (const sd of statDefs) {
      ws.getCell(rowNum, sd.colNum).value = Number(act[sd.key]) || 0;
    }

    for (let c = 2; c <= lastCol; c++) {
      const cell = ws.getCell(rowNum, c);
      cell.border = THIN_BORDER;
      cell.font = { name: '微軟正黑體', size: 10 };
      cell.alignment = {
        horizontal: c === 3 ? 'left' : 'center',
        vertical: 'middle',
        wrapText: c === 3,
      };
    }
  });

  return wb;
}

/**
 * 瀏覽器端一鍵下載 .xlsx 總表
 */
export async function downloadMasterExcel(activities, monthStr, sheetTitle, settings = null) {
  const wb = await buildMasterWorkbook(activities, monthStr, sheetTitle, settings);
  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const [y, m] = (monthStr || '2026-08').split('-');
  a.href = url;
  a.download = `天水圍婦聯_安老服務總表_${y}年${parseInt(m, 10)}月.xlsx`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
