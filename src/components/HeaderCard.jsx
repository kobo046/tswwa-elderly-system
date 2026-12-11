import React from 'react';
import { RefreshCw, Settings, Plus, FileSpreadsheet, CalendarPlus, Building2, Lock } from 'lucide-react';

export default function HeaderCard({
  settings,
  isUnlocked,
  syncStatus,
  isSyncing,
  onRefresh,
  onOpenSettings,
  onAddActivity,
  onAddLeave,
  onQuickExport,
  onLock,
}) {
  const isCloud = Boolean(settings.gasUrl);

  return (
    <header className="lg:hidden bg-white rounded-3xl shadow-card border border-slate-100 p-4 sm:p-5 mb-4">
      <div className="flex items-start gap-3.5">
        <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-br from-[#1b7f8c] to-[#0f5d51] flex items-center justify-center text-white shrink-0 shadow-sm">
          <Building2 className="w-7 h-7" />
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="text-lg sm:text-xl font-bold text-slate-900 leading-snug tracking-tight">
            {settings.orgTitle}
          </h1>
          <div className="flex flex-wrap items-center gap-2 mt-1.5">
            {isCloud ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                {syncStatus || '已連接 Google Sheet 總表'}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                本機即時模式（可於設定連接 Google Sheet）
              </span>
            )}
          </div>
          {!isUnlocked && settings.requirePin && (
            <p className="text-xs text-slate-500 mt-1.5">
              已啟用團隊存取碼保護・請先解鎖
            </p>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 mt-4">
        <button
          type="button"
          onClick={onRefresh}
          disabled={isSyncing}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 active:scale-[0.98] text-xs sm:text-sm font-medium text-slate-700 transition"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
          刷新
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 active:scale-[0.98] text-xs sm:text-sm font-medium text-slate-700 transition"
        >
          <Settings className="w-3.5 h-3.5 text-slate-500" />
          總表設定
        </button>

        {isUnlocked && (
          <>
            <button
              type="button"
              onClick={onAddActivity}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-brand-600 hover:bg-brand-700 active:scale-[0.98] text-xs sm:text-sm font-semibold text-white shadow-sm transition"
            >
              <Plus className="w-3.5 h-3.5" />
              新增活動
            </button>

            <button
              type="button"
              onClick={onAddLeave}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-purple-200 bg-purple-50 hover:bg-purple-100 active:scale-[0.98] text-xs sm:text-sm font-medium text-purple-800 transition"
            >
              <CalendarPlus className="w-3.5 h-3.5" />
              登記請假
            </button>

            <button
              type="button"
              onClick={onQuickExport}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 active:scale-[0.98] text-xs sm:text-sm font-medium text-emerald-800 transition"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              匯出 Excel
            </button>

            {settings.requirePin && (
              <button
                type="button"
                onClick={onLock}
                title="鎖定畫面"
                className="ml-auto inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs text-slate-500 transition"
              >
                <Lock className="w-3.5 h-3.5" />
                鎖定
              </button>
            )}
          </>
        )}
      </div>
    </header>
  );
}
