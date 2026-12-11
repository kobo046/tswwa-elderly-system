// 嚴格對應天水圍婦聯安老服務資料系統 Excel 總表（45 欄 A–AS）

export const EXCEL_FILLS = {
  YELLOW: 'FFFFFF99', // 通用淺黃
  GREEN: 'FF92D050',  // 賽馬會:樂載耆蹤
  CYAN: 'FF00CCFF',   // 成人教育基金 / AESS
  ORANGE: 'FFFFD966', // 社署:老有所為
};

export const TARGET_GROUPS = [
  { key: 'elderly_60', col: 'D', label: '60歲或以上長者', fill: EXCEL_FILLS.YELLOW, group: 'general' },
  { key: 'hidden_elderly', col: 'E', label: '隱蔽長者(樂戴耆蹤適用)', fill: EXCEL_FILLS.GREEN, group: 'jcc' },
  { key: 'home_elderly', col: 'F', label: '院舍長者(老有所為適用)', fill: EXCEL_FILLS.ORANGE, group: 'swd' },
  { key: 'new_immigrant_women', col: 'G', label: '新移民/弱勢婦女', fill: EXCEL_FILLS.YELLOW, group: 'general' },
  { key: 'women', col: 'H', label: '婦女', fill: EXCEL_FILLS.YELLOW, group: 'general' },
  { key: 'family', col: 'I', label: '家庭', fill: EXCEL_FILLS.YELLOW, group: 'general' },
  { key: 'adults', col: 'J', label: '成年人', fill: EXCEL_FILLS.YELLOW, group: 'general' },
  { key: 'youth_12_18', col: 'K', label: '12至18歲青年', fill: EXCEL_FILLS.YELLOW, group: 'general' },
  { key: 'child_p4_p6', col: 'L', label: '小四至小六兒童', fill: EXCEL_FILLS.YELLOW, group: 'general' },
  { key: 'child_p1_p3', col: 'M', label: '小一至小三兒童', fill: EXCEL_FILLS.YELLOW, group: 'general' },
  { key: 'toddler_4_6', col: 'N', label: '4至6歲幼兒', fill: EXCEL_FILLS.YELLOW, group: 'general' },
  { key: 'other_community', col: 'O', label: '其他(義工、社區人士)', fill: EXCEL_FILLS.YELLOW, group: 'general' },
  { key: 'aess_65_plus', col: 'P', label: '65歲以上長者(AESS)', fill: EXCEL_FILLS.CYAN, group: 'aess' },
  { key: 'aess_55_64', col: 'Q', label: '55-64(AESS)', fill: EXCEL_FILLS.CYAN, group: 'aess' },
  { key: 'aess_15_54', col: 'R', label: '15-54(AESS)', fill: EXCEL_FILLS.CYAN, group: 'aess' },
];

export const JCC_CATEGORIES = [
  { key: 'street_booth', col: 'S', label: '街站', fill: EXCEL_FILLS.GREEN },
  { key: 'home_visit', col: 'T', label: '洗樓/探訪', fill: EXCEL_FILLS.GREEN },
  { key: 'group', col: 'U', label: '小組', fill: EXCEL_FILLS.GREEN },
  { key: 'volunteer_training', col: 'V', label: '義工培訓', fill: EXCEL_FILLS.GREEN },
  { key: 'volunteer_gathering', col: 'W', label: '義工聚會', fill: EXCEL_FILLS.GREEN },
  { key: 'cat_other', col: 'X', label: '其他', fill: EXCEL_FILLS.YELLOW },
];

export const FUNDS = [
  { key: 'jcc_elderly', col: 'Y', label: '賽馬會:樂載耆蹤', fill: EXCEL_FILLS.GREEN, badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200', dotColor: '#22c55e', theme: 'jcc' },
  { key: 'ep_home', col: 'Z', label: '伙伴倡自強:悅己。家事坊', fill: EXCEL_FILLS.YELLOW, badgeClass: 'bg-amber-100 text-amber-800 border-amber-200', dotColor: '#f59e0b', theme: 'general' },
  { key: 'swd_active', col: 'AA', label: '社署:老有所為', fill: EXCEL_FILLS.ORANGE, badgeClass: 'bg-orange-100 text-orange-800 border-orange-200', dotColor: '#f97316', theme: 'swd' },
  { key: 'env_fund', col: 'AB', label: '環保基金', fill: EXCEL_FILLS.YELLOW, badgeClass: 'bg-lime-100 text-lime-800 border-lime-200', dotColor: '#84cc16', theme: 'general' },
  { key: 'adult_edu', col: 'AC', label: '成人教育基金', fill: EXCEL_FILLS.CYAN, badgeClass: 'bg-sky-100 text-sky-800 border-sky-200', dotColor: '#0ea5e9', theme: 'aess' },
  { key: 'civic_edu', col: 'AD', label: '公民教育委員會', fill: EXCEL_FILLS.YELLOW, badgeClass: 'bg-indigo-100 text-indigo-800 border-indigo-200', dotColor: '#6366f1', theme: 'general' },
  { key: 'hkjc', col: 'AE', label: '賽馬會', fill: EXCEL_FILLS.YELLOW, badgeClass: 'bg-teal-100 text-teal-800 border-teal-200', dotColor: '#14b8a6', theme: 'general' },
  { key: 'had', col: 'AF', label: '民政署', fill: EXCEL_FILLS.YELLOW, badgeClass: 'bg-blue-100 text-blue-800 border-blue-200', dotColor: '#3b82f6', theme: 'general' },
  { key: 'hkwf', col: 'AG', label: '香港婦聯', fill: EXCEL_FILLS.YELLOW, badgeClass: 'bg-pink-100 text-pink-800 border-pink-200', dotColor: '#ec4899', theme: 'general' },
  { key: 'self_funded', col: 'AH', label: '中心自資活動', fill: EXCEL_FILLS.YELLOW, badgeClass: 'bg-slate-100 text-slate-800 border-slate-200', dotColor: '#64748b', theme: 'general' },
  { key: 'fund_other', col: 'AI', label: '其他', fill: EXCEL_FILLS.YELLOW, badgeClass: 'bg-stone-100 text-stone-700 border-stone-200', dotColor: '#78716c', theme: 'general' },
];

export const ACTIVITY_FORMATS = [
  { key: 'service', col: 'AJ', label: '服務' },
  { key: 'activity', col: 'AK', label: '活動' },
  { key: 'class_group', col: 'AL', label: '班組' },
];

export const ACTIVITY_STATUSES = [
  { key: 'completed', col: 'AM', label: '完結' },
  { key: 'ongoing', col: 'AN', label: '未完' },
];

export const LEAVE_TYPES = [
  { key: 'OFF', shortLabel: '例假', label: '例假', badgeClass: 'bg-teal-100 text-teal-800 border-teal-200', dotColor: '#0d9488' },
  { key: 'AL', shortLabel: 'AL', label: '年假 (AL)', badgeClass: 'bg-purple-100 text-purple-800 border-purple-200', dotColor: '#9333ea' },
  { key: 'SL', shortLabel: 'SL', label: '病假 (SL)', badgeClass: 'bg-rose-100 text-rose-800 border-rose-200', dotColor: '#e11d48' },
  { key: 'CL', shortLabel: 'CL', label: '補假 (CL)', badgeClass: 'bg-violet-100 text-violet-800 border-violet-200', dotColor: '#7c3aed' },
  { key: 'OUT', shortLabel: '外勤', label: '外勤 / 家訪外出', badgeClass: 'bg-cyan-100 text-cyan-800 border-cyan-200', dotColor: '#0891b2' },
  { key: 'MEETING', shortLabel: '會議', label: '會議 / 培訓', badgeClass: 'bg-slate-200 text-slate-800 border-slate-300', dotColor: '#475569' },
  { key: 'OTHER', shortLabel: '其他', label: '其他日程', badgeClass: 'bg-gray-100 text-gray-700 border-gray-200', dotColor: '#6b7280' },
];

export const LEAVE_PERIODS = ['全日', '上午 (AM)', '下午 (PM)'];

export const DEFAULT_SETTINGS = {
  orgTitle: '天水圍婦聯・安老服務記錄及日程系統',
  sheetTitle: '天水圍婦聯 安老服務 資料系統',
  teamPin: '1234',
  requirePin: true,
  staffList: ['S', 'H', 'T', 'F'],
  gasUrl: 'https://script.google.com/macros/s/AKfycbzOv4m-2Z0JlCFnDqKYek0Udf5fMEPLWmzVCNiqsW_VdULZHNrJDTqKIwWHRUMJQ9qD8A/exec',
  customTargets: [],
  customCategories: [],
  customFunds: [],
  customFormats: [],
};

export function getAllTargets(settings) {
  return [...TARGET_GROUPS, ...(settings?.customTargets || [])];
}

export function getAllCategories(settings) {
  return [...JCC_CATEGORIES, ...(settings?.customCategories || [])];
}

export function getAllFunds(settings) {
  return [...FUNDS, ...(settings?.customFunds || [])];
}

export function getAllFormats(settings) {
  return [...ACTIVITY_FORMATS, ...(settings?.customFormats || [])];
}

export function getFundMeta(fundKey, settings) {
  const all = getAllFunds(settings);
  return (
    all.find((f) => f.key === fundKey) || {
      key: fundKey || 'custom',
      label: fundKey || '其他',
      fill: EXCEL_FILLS.YELLOW,
      badgeClass: 'bg-teal-50 text-teal-800 border-teal-200',
      dotColor: '#14b8a6',
      theme: 'general',
    }
  );
}

export function getLeaveTypeMeta(typeKey) {
  return LEAVE_TYPES.find((l) => l.key === typeKey) || LEAVE_TYPES[LEAVE_TYPES.length - 1];
}
