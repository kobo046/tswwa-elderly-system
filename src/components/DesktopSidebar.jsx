import React from 'react';
import {
  Building2,
  CalendarDays,
  ClipboardList,
  UserMinus,
  BarChart3,
  Plus,
  CalendarPlus,
  FileSpreadsheet,
  RefreshCw,
  Settings,
  Lock,
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'calendar', label: '日曆日程', desc: '班組活動與請假總覽', icon: CalendarDays },
  { id: 'activities', label: '活動記錄清單', desc: '管理、搜尋與複製活動', icon: ClipboardList },
  { id: 'leaves', label: '同工請假外出', desc: '年假、病假與外勤登記', icon: UserMinus },
  { id: 'reports', label: '月度統計與總表', desc: '一鍵生成標準 Excel', icon: BarChart3 },
];

export default function DesktopSidebar({
  settings,
  activeTab,
  onChangeTab,
  isUnlocked,
  syncStatus,
  isSyncing,
  counts,
  onRefresh,
  onOpenSettings,
  onAddActivity,
  onAddLeave,
  onQuickExport,
  onLock,
}) {
  const isCloud = Boolean(settings.gasUrl);

  return (
    <aside className="hidden lg:flex lg:flex-col lg:w-72 lg:fixed lg:inset-y-0 lg:left-0 bg-white border-r border-slate-200/80 z-30">
      {/* 品牌與狀態 */}
      <div className="p-5 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#1b7f8c] to-[#0f5d51] flex items-center justify-center text-white shrink-0 shadow-sm">
            <Building2 className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <h1 className="text-sm font-extrabold text-slate-900 leading-snug">
              天水圍婦聯
            </h1>
            <p className="text-xs font-medium text-slate-500 truncate">
              安老服務記錄及日程系統
            </p>
          </div>
        </div>

        <div className="mt-3">
          {isCloud ? (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              {syncStatus || '已連接 Google Sheet 總表'}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-800">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
              本機即時模式
            </span>
          )}
        </div>
      </div>

      {/* 快捷操作按鈕 */}
      {isUnlocked && (
        <div className="p-4 border-b border-slate-100 space-y-2">
          <button
            type="button"
            onClick={onAddActivity}
            className="w-full py-2.5 px-3.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 shadow-sm transition"
          >
            <Plus className="w-4 h-4" />
            新增活動 / 班組
          </button>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onAddLeave}
              className="py-2 px-2.5 rounded-xl border border-purple-200 bg-purple-50 hover:bg-purple-100 text-purple-800 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition"
            >
              <CalendarPlus className="w-3.5 h-3.5" />
              登記請假
            </button>
            <button
              type="button"
              onClick={onQuickExport}
              className="py-2 px-2.5 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              匯出總表
            </button>
          </div>
        </div>
      )}

      {/* 主導覽選單 */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          const badge =
            item.id === 'activities'
              ? counts.activities
              : item.id === 'leaves'
              ? counts.leaves
              : null;

          return (
            <button
              key={item.id}
              type="button"
              disabled={!isUnlocked}
              onClick={() => onChangeTab(item.id)}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-left transition ${
                isActive
                  ? 'bg-brand-50 text-brand-800 border border-brand-200/80 shadow-2xs'
                  : 'text-slate-600 hover:bg-slate-50 border border-transparent'
              } ${!isUnlocked ? 'opacity-45 cursor-not-allowed' : ''}`}
            >
              <div
                className={`p-2 rounded-lg ${
                  isActive ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-500'
                }`}
              >
                <Icon className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold truncate">{item.label}</span>
                  {badge !== null && (
                    <span
                      className={`text-[11px] font-bold px-1.5 py-0.5 rounded-md ${
                        isActive
                          ? 'bg-brand-600 text-white'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {badge}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-400 truncate mt-0.5">{item.desc}</p>
              </div>
            </button>
          );
        })}
      </nav>

      {/* 底部系統工具 */}
      <div className="p-3 border-t border-slate-100 bg-slate-50/70 flex items-center gap-1.5">
        <button
          type="button"
          onClick={onRefresh}
          disabled={isSyncing}
          className="flex-1 py-2 px-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center justify-center gap-1.5"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
          刷新
        </button>
        <button
          type="button"
          onClick={onOpenSettings}
          className="flex-1 py-2 px-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center justify-center gap-1.5"
        >
          <Settings className="w-3.5 h-3.5" />
          設定
        </button>
        {isUnlocked && settings.requirePin && (
          <button
            type="button"
            onClick={onLock}
            title="鎖定畫面"
            className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-500"
          >
            <Lock className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </aside>
  );
}
