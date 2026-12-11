import React, { useState, useMemo } from 'react';
import { FileSpreadsheet, Upload, AlertCircle, CheckCircle2, Users, Layers, HeartHandshake } from 'lucide-react';
import { getAllFunds } from '../constants/schema.js';
import { downloadMasterExcel, expandActivitiesForExport } from '../services/excelExporter.js';

export default function ReportsView({
  activities,
  selectedMonth,
  onChangeMonth,
  sheetTitle,
  settings,
  onImportExcel,
}) {
  const [includeOngoing, setIncludeOngoing] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);

  // 嚴格按「完結月份」篩選（預設只計入已完結活動）
  const reportActivities = useMemo(() => {
    return activities.filter((act) => {
      const m = act.completionMonth || (act.endDate || act.date || '').slice(0, 7);
      if (m !== selectedMonth) return false;
      if (!includeOngoing && act.status !== 'completed') return false;
      return true;
    });
  }, [activities, selectedMonth, includeOngoing]);

  const ongoingInMonthCount = useMemo(() => {
    return activities.filter((act) => {
      const m = act.completionMonth || (act.endDate || act.date || '').slice(0, 7);
      return m === selectedMonth && act.status !== 'completed';
    }).length;
  }, [activities, selectedMonth]);

  const previewRows = useMemo(
    () => expandActivitiesForExport(reportActivities),
    [reportActivities]
  );

  const stats = useMemo(() => {
    return previewRows.reduce(
      (acc, act) => {
        acc.count += 1;
        acc.sessions += Number(act.sessions) || 0;
        acc.attendees += Number(act.attendees) || 0;
        acc.attendanceCount += Number(act.attendanceCount) || 0;
        acc.volunteersPlan += Number(act.volunteersPlan) || 0;
        acc.volunteersCount += Number(act.volunteersCount) || 0;
        return acc;
      },
      {
        count: 0,
        sessions: 0,
        attendees: 0,
        attendanceCount: 0,
        volunteersPlan: 0,
        volunteersCount: 0,
      }
    );
  }, [previewRows]);

  const fundBreakdown = useMemo(() => {
    const map = {};
    reportActivities.forEach((act) => {
      (act.funds || []).forEach((fk) => {
        if (!map[fk]) map[fk] = { count: 0, attendanceCount: 0 };
        map[fk].count += 1;
        map[fk].attendanceCount += Number(act.attendanceCount) || 0;
      });
    });
    return getAllFunds(settings).filter((f) => map[f.key]).map((f) => ({
      ...f,
      ...map[f.key],
    }));
  }, [reportActivities, settings]);

  const staffBreakdown = useMemo(() => {
    const map = {};
    reportActivities.forEach((act) => {
      const s = act.staff || '未指定';
      if (!map[s]) map[s] = { count: 0, sessions: 0, attendanceCount: 0 };
      map[s].count += 1;
      map[s].sessions += Number(act.sessions) || 0;
      map[s].attendanceCount += Number(act.attendanceCount) || 0;
    });
    return Object.entries(map).sort((a, b) => b[1].count - a[1].count);
  }, [reportActivities]);

  const handleExport = async () => {
    setExporting(true);
    try {
      await downloadMasterExcel(reportActivities, selectedMonth, sheetTitle, settings);
    } catch (err) {
      alert(`匯出 Excel 失敗：${err.message}`);
    } finally {
      setExporting(false);
    }
  };

  const handleExcelFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !onImportExcel) return;
    setImporting(true);
    try {
      await onImportExcel(file);
    } finally {
      setImporting(false);
    }
  };

  const [y, m] = (selectedMonth || '2026-08').split('-');

  return (
    <div className="space-y-4">
      {/* 匯出主卡片 */}
      <div className="bg-white rounded-3xl shadow-card border border-slate-100 p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {y}年{parseInt(m, 10)}月 服務總表與統計
            </h2>
            <p className="text-xs text-rose-600 font-semibold mt-1 inline-flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5" />
              須於每月 7 日前呈交上一個月份的數字
            </p>
          </div>

          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => onChangeMonth(e.target.value)}
            className="px-3 py-2 text-sm font-semibold rounded-xl border border-slate-200 bg-white focus:border-brand-600 outline-none"
          />
        </div>

        <div className="p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-200/80 space-y-2">
          <div className="flex items-start gap-2 text-xs text-emerald-900">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">自動生成 100% 相同格式的 Excel 總表（1ST 工作表，A–AS 共 45 欄）</p>
              <p className="text-emerald-800/90 mt-0.5">
                規則：預設只計入「完結月份」為 <b>{selectedMonth}</b> 且狀況為<b>「完結」</b>的活動（共 <b>{reportActivities.length}</b> 筆）。
              </p>
            </div>
          </div>

          {ongoingInMonthCount > 0 && (
            <label className="inline-flex items-center gap-2 text-xs text-slate-700 pt-1 cursor-pointer">
              <input
                type="checkbox"
                checked={includeOngoing}
                onChange={(e) => setIncludeOngoing(e.target.checked)}
                className="rounded text-brand-600"
              />
              本月另有 {ongoingInMonthCount} 筆「未完」活動，暫不計入（勾選此項可一併匯出核對）
            </label>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <button
            type="button"
            onClick={handleExport}
            disabled={exporting}
            className="sm:col-span-2 py-3.5 px-4 rounded-2xl bg-brand-600 hover:bg-brand-700 active:scale-[0.99] text-white font-bold text-sm sm:text-base flex items-center justify-center gap-2 shadow-sm transition"
          >
            <FileSpreadsheet className="w-5 h-5" />
            {exporting
              ? '正在生成標準格式 Excel...'
              : `一鍵下載 ${y}年${parseInt(m, 10)}月 Excel 總表 (.xlsx)`}
          </button>

          <label className="py-3.5 px-4 rounded-2xl border-2 border-dashed border-brand-300 bg-brand-50/50 hover:bg-brand-50 text-brand-800 font-bold text-sm flex items-center justify-center gap-2 cursor-pointer transition">
            <Upload className="w-4 h-4" />
            {importing ? '匯入中...' : '匯入現有 Excel (.xlsx)'}
            <input
              type="file"
              accept=".xlsx"
              onChange={handleExcelFileChange}
              disabled={importing}
              className="hidden"
            />
          </label>
        </div>
      </div>

      {/* 數據摘要卡 */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="bg-white rounded-2xl shadow-card border border-slate-100 p-3.5">
          <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
            <Layers className="w-3.5 h-3.5 text-brand-600" />
            已完結活動 / 總節數
          </div>
          <p className="text-xl font-extrabold text-slate-900 mt-1.5">
            {stats.count} <span className="text-xs font-semibold text-slate-400">項 / {stats.sessions} 節</span>
          </p>
        </div>

        <div className="bg-white rounded-2xl shadow-card border border-slate-100 p-3.5">
          <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
            <Users className="w-3.5 h-3.5 text-sky-600" />
            出席總人數
          </div>
          <p className="text-xl font-extrabold text-slate-900 mt-1.5">
            {stats.attendees} <span className="text-xs font-semibold text-slate-400">人</span>
          </p>
        </div>

        <div className="bg-white rounded-2xl shadow-card border border-slate-100 p-3.5">
          <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
            <Users className="w-3.5 h-3.5 text-emerald-600" />
            出席總人次
          </div>
          <p className="text-xl font-extrabold text-slate-900 mt-1.5">
            {stats.attendanceCount} <span className="text-xs font-semibold text-slate-400">人次</span>
          </p>
        </div>

        <div className="bg-white rounded-2xl shadow-card border border-slate-100 p-3.5">
          <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
            <HeartHandshake className="w-3.5 h-3.5 text-amber-600" />
            義工策劃 / 出席人次
          </div>
          <p className="text-xl font-extrabold text-slate-900 mt-1.5">
            {stats.volunteersPlan} <span className="text-xs font-semibold text-slate-400">人 / {stats.volunteersCount} 人次</span>
          </p>
        </div>
      </div>

      {/* 按基金與同工統計 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="bg-white rounded-3xl shadow-card border border-slate-100 p-4">
          <h3 className="text-sm font-bold text-slate-900 mb-3">按基金項目統計</h3>
          {fundBreakdown.length === 0 ? (
            <p className="text-xs text-slate-400 py-4 text-center">本月暫無已完結記錄</p>
          ) : (
            <div className="space-y-2.5">
              {fundBreakdown.map((item) => {
                const pct = stats.count > 0 ? Math.round((item.count / stats.count) * 100) : 0;
                return (
                  <div key={item.key}>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-semibold text-slate-700">{item.label}</span>
                      <span className="text-slate-500">
                        <b>{item.count}</b> 項 ・ {item.attendanceCount} 人次
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${Math.max(pct, 6)}%`, backgroundColor: item.dotColor }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="bg-white rounded-3xl shadow-card border border-slate-100 p-4">
          <h3 className="text-sm font-bold text-slate-900 mb-3">按負責同工統計</h3>
          {staffBreakdown.length === 0 ? (
            <p className="text-xs text-slate-400 py-4 text-center">本月暫無已完結記錄</p>
          ) : (
            <div className="space-y-2">
              {staffBreakdown.map(([staff, data]) => (
                <div
                  key={staff}
                  className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-xs"
                >
                  <span className="px-2 py-0.5 rounded-lg bg-slate-800 text-white font-bold">
                    {staff}
                  </span>
                  <div className="text-slate-600 space-x-3">
                    <span>
                      活動 <b>{data.count}</b> 項
                    </span>
                    <span>
                      節數 <b>{data.sessions}</b>
                    </span>
                    <span>
                      人次 <b>{data.attendanceCount}</b>
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 電腦版：匯出前即時核對預覽表 */}
      <div className="hidden lg:block bg-white rounded-3xl shadow-card border border-slate-100 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900">
            本月 Excel 總表匯出預覽（共 {previewRows.length} 列將寫入 1ST 工作表第 17 列起）
          </h3>
          <span className="text-xs text-slate-400">下載前可直接核對數字</span>
        </div>
        {previewRows.length === 0 ? (
          <p className="text-xs text-slate-400 py-8 text-center">本月暫無可匯出的已完結記錄</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-amber-50/70 border-b border-slate-200 text-[11px] font-bold text-slate-700">
                  <th className="py-2.5 px-3">#</th>
                  <th className="py-2.5 px-3">同工 (B)</th>
                  <th className="py-2.5 px-3">活動名稱 (C)</th>
                  <th className="py-2.5 px-3 text-center">總節數 (AO)</th>
                  <th className="py-2.5 px-3 text-center">總人數 (AP)</th>
                  <th className="py-2.5 px-3 text-center">總人次 (AQ)</th>
                  <th className="py-2.5 px-3 text-center">策劃義工 (AR)</th>
                  <th className="py-2.5 px-3 text-center">義工人次 (AS)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {previewRows.map((act, idx) => (
                  <tr key={act.id} className="hover:bg-slate-50">
                    <td className="py-2 px-3 text-slate-400">{17 + idx}</td>
                    <td className="py-2 px-3 font-bold text-slate-800">{act.staff}</td>
                    <td className="py-2 px-3 text-slate-800">{act.title}</td>
                    <td className="py-2 px-3 text-center">{act.sessions}</td>
                    <td className="py-2 px-3 text-center">{act.attendees}</td>
                    <td className="py-2 px-3 text-center font-semibold">{act.attendanceCount}</td>
                    <td className="py-2 px-3 text-center">{act.volunteersPlan}</td>
                    <td className="py-2 px-3 text-center">{act.volunteersCount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
