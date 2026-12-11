import React, { useState, useMemo } from 'react';
import { Search, Plus, Edit3, Copy, Trash2, CheckCircle2, Clock } from 'lucide-react';
import { getFundMeta, getAllFormats } from '../constants/schema.js';

export default function ActivityListView({
  activities,
  staffList,
  settings,
  selectedMonth,
  onChangeMonth,
  onAdd,
  onEdit,
  onDuplicate,
  onDelete,
  onToggleComplete,
}) {
  const [search, setSearch] = useState('');
  const [staffFilter, setStaffFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const filtered = useMemo(() => {
    return activities
      .filter((a) => {
        const monthMatch =
          !selectedMonth ||
          a.completionMonth === selectedMonth ||
          (a.date && a.date.startsWith(selectedMonth));
        const staffMatch = staffFilter === 'ALL' || a.staff === staffFilter;
        const statusMatch = statusFilter === 'ALL' || a.status === statusFilter;
        const q = search.trim().toLowerCase();
        const searchMatch =
          !q ||
          (a.title || '').toLowerCase().includes(q) ||
          (a.staff || '').toLowerCase().includes(q) ||
          (a.notes || '').toLowerCase().includes(q);
        return monthMatch && staffMatch && statusMatch && searchMatch;
      })
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  }, [activities, selectedMonth, staffFilter, statusFilter, search]);

  return (
    <div className="space-y-3">
      {/* 篩選列 */}
      <div className="bg-white rounded-3xl shadow-card border border-slate-100 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-slate-900">
            活動記錄清單 <span className="text-xs font-normal text-slate-500">({filtered.length} 筆)</span>
          </h2>
          <button
            type="button"
            onClick={onAdd}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold shadow-sm"
          >
            <Plus className="w-3.5 h-3.5" />
            新增記錄
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
          <div className="relative sm:col-span-2">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="搜尋活動名稱、家訪編號、備註..."
              className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 focus:border-brand-600 outline-none"
            />
          </div>

          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => onChangeMonth(e.target.value)}
            className="px-3 py-2 text-xs rounded-xl border border-slate-200 focus:border-brand-600 outline-none bg-white"
          />

          <div className="grid grid-cols-2 gap-1.5">
            <select
              value={staffFilter}
              onChange={(e) => setStaffFilter(e.target.value)}
              className="px-2 py-2 text-xs rounded-xl border border-slate-200 bg-white outline-none"
            >
              <option value="ALL">全部同工</option>
              {staffList.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-2 py-2 text-xs rounded-xl border border-slate-200 bg-white outline-none"
            >
              <option value="ALL">全部狀況</option>
              <option value="completed">已完結</option>
              <option value="ongoing">未完</option>
            </select>
          </div>
        </div>
      </div>

      {/* 活動卡片列表 */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-3xl shadow-card border border-slate-100 p-10 text-center">
          <p className="text-sm text-slate-500">此篩選條件下暫無活動記錄</p>
          <button
            type="button"
            onClick={onAdd}
            className="mt-3 px-4 py-2 rounded-xl bg-brand-600 text-white text-xs font-semibold"
          >
            立即新增第一筆記錄
          </button>
        </div>
      ) : (
        <>
          {/* 電腦版：清晰表格檢視 */}
          <div className="hidden lg:block bg-white rounded-3xl shadow-card border border-slate-100 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100 text-[11px] font-bold text-slate-500 uppercase">
                    <th className="py-3 px-4">同工</th>
                    <th className="py-3 px-4">活動名稱 / 備註</th>
                    <th className="py-3 px-4">日期時間</th>
                    <th className="py-3 px-4">基金 / 形式</th>
                    <th className="py-3 px-4 text-center">節 / 人 / 人次</th>
                    <th className="py-3 px-4 text-center">狀況</th>
                    <th className="py-3 px-4 text-right">操作</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filtered.map((act) => {
                    const firstFund = getFundMeta((act.funds || [])[0], settings);
                    const fmtLabel =
                      getAllFormats(settings).find((f) => f.key === act.format)?.label || '活動';
                    const isCompleted = act.status === 'completed';

                    return (
                      <tr key={act.id} className="hover:bg-slate-50/80 transition">
                        <td className="py-3 px-4 align-top">
                          <span className="inline-block px-2 py-0.5 rounded-lg bg-slate-800 text-white font-bold">
                            {act.staff}
                          </span>
                        </td>
                        <td className="py-3 px-4 align-top max-w-xs">
                          <p className="font-bold text-slate-900 leading-snug">{act.title}</p>
                          {act.notes && (
                            <p className="text-[11px] text-slate-400 mt-0.5 truncate">{act.notes}</p>
                          )}
                        </td>
                        <td className="py-3 px-4 align-top text-slate-600 whitespace-nowrap">
                          <div>
                            {act.date}
                            {act.endDate && act.endDate !== act.date ? ` ~ ${act.endDate}` : ''}
                          </div>
                          {act.startTime && (
                            <div className="text-[11px] text-slate-400">
                              {act.startTime}–{act.endTime}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4 align-top">
                          <div className="flex flex-wrap gap-1">
                            <span
                              className={`px-2 py-0.5 rounded-lg border text-[11px] font-semibold ${firstFund.badgeClass}`}
                            >
                              {firstFund.label}
                            </span>
                            <span className="px-2 py-0.5 rounded-lg bg-slate-100 text-slate-600 text-[11px]">
                              {fmtLabel}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-4 align-top text-center whitespace-nowrap font-semibold text-slate-700">
                          {act.sessions} / {act.attendees} / {act.attendanceCount}
                          {(act.volunteersPlan > 0 || act.volunteersCount > 0) && (
                            <div className="text-[10px] text-emerald-700 font-medium">
                              義工 {act.volunteersPlan}人・{act.volunteersCount}人次
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4 align-top text-center whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => onToggleComplete(act)}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition ${
                              isCompleted
                                ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                                : 'bg-amber-100 text-amber-800 hover:bg-amber-200'
                            }`}
                          >
                            {isCompleted ? (
                              <CheckCircle2 className="w-3 h-3" />
                            ) : (
                              <Clock className="w-3 h-3" />
                            )}
                            {isCompleted ? `完結 (${act.completionMonth})` : '未完'}
                          </button>
                        </td>
                        <td className="py-3 px-4 align-top text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onEdit(act)}
                              className="p-1.5 rounded-lg hover:bg-slate-200/70 text-slate-600"
                              title="編輯"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDuplicate(act)}
                              className="p-1.5 rounded-lg hover:bg-slate-200/70 text-slate-600"
                              title="複製此活動"
                            >
                              <Copy className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (window.confirm(`確定要刪除「${act.title}」嗎？`)) {
                                  onDelete(act.id);
                                }
                              }}
                              className="p-1.5 rounded-lg hover:bg-rose-50 text-slate-400 hover:text-rose-600"
                              title="刪除"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* 手機版：卡片列表 */}
          <div className="lg:hidden space-y-2.5">
          {filtered.map((act) => {
            const firstFund = getFundMeta((act.funds || [])[0], settings);
            const fmtLabel =
              getAllFormats(settings).find((f) => f.key === act.format)?.label || '活動';
            const isCompleted = act.status === 'completed';

            return (
              <div
                key={act.id}
                className="bg-white rounded-2xl shadow-card border border-slate-100 p-4 hover:border-brand-200 transition"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                      <span className="px-2 py-0.5 rounded-lg bg-slate-800 text-white text-[11px] font-bold">
                        {act.staff}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-lg border text-[11px] font-semibold ${firstFund.badgeClass}`}
                      >
                        {firstFund.label}
                      </span>
                      <span className="px-2 py-0.5 rounded-lg bg-slate-100 text-slate-600 text-[11px] font-medium">
                        {fmtLabel}
                      </span>
                      <button
                        type="button"
                        onClick={() => onToggleComplete(act)}
                        title="點擊切換完結／未完狀態"
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-semibold transition ${
                          isCompleted
                            ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                            : 'bg-amber-100 text-amber-800 hover:bg-amber-200'
                        }`}
                      >
                        {isCompleted ? (
                          <CheckCircle2 className="w-3 h-3" />
                        ) : (
                          <Clock className="w-3 h-3" />
                        )}
                        {isCompleted ? `完結 (${act.completionMonth})` : '未完'}
                      </button>
                    </div>

                    <h3 className="text-sm font-bold text-slate-900 leading-snug break-words">
                      {act.title}
                    </h3>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1.5 text-xs text-slate-500">
                      <span>
                        日期：{act.date}
                        {act.endDate && act.endDate !== act.date ? ` 至 ${act.endDate}` : ''}
                        {act.startTime ? ` ${act.startTime}-${act.endTime}` : ''}
                      </span>
                      {act.notes && <span>備註：{act.notes}</span>}
                    </div>

                    <div className="flex flex-wrap gap-2 mt-2.5 text-[11px]">
                      <span className="px-2 py-0.5 rounded-md bg-slate-50 border border-slate-200 text-slate-700">
                        節數 <b>{act.sessions}</b>
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-slate-50 border border-slate-200 text-slate-700">
                        人數 <b>{act.attendees}</b>
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-slate-50 border border-slate-200 text-slate-700">
                        人次 <b>{act.attendanceCount}</b>
                      </span>
                      {(act.volunteersPlan > 0 || act.volunteersCount > 0) && (
                        <span className="px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800">
                          義工 <b>{act.volunteersPlan}</b>人 / <b>{act.volunteersCount}</b>人次
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onEdit(act)}
                      className="p-2 rounded-xl hover:bg-slate-100 text-slate-600"
                      title="編輯"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDuplicate(act)}
                      className="p-2 rounded-xl hover:bg-slate-100 text-slate-600"
                      title="複製此活動"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm(`確定要刪除「${act.title}」嗎？`)) {
                          onDelete(act.id);
                        }
                      }}
                      className="p-2 rounded-xl hover:bg-rose-50 text-slate-400 hover:text-rose-600"
                      title="刪除"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
          </div>
        </>
      )}
    </div>
  );
}
