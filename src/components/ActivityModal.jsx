import React, { useState, useEffect } from 'react';
import { X, Sparkles, Check, Calendar, Plus } from 'lucide-react';
import {
  ACTIVITY_STATUSES,
  getAllTargets,
  getAllCategories,
  getAllFunds,
  getAllFormats,
} from '../constants/schema.js';

function getTodayStr() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function QuickAddChip({ placeholder, onAdd }) {
  const [open, setOpen] = useState(false);
  const [val, setVal] = useState('');

  const commit = () => {
    const trimmed = val.trim();
    if (!trimmed) {
      setOpen(false);
      return;
    }
    onAdd(trimmed);
    setVal('');
    setOpen(false);
  };

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="px-2.5 py-1.5 rounded-xl text-xs font-semibold border border-dashed border-brand-400 text-brand-700 bg-brand-50/50 hover:bg-brand-100/70 transition inline-flex items-center gap-1"
      >
        <Plus className="w-3 h-3" />
        新增
      </button>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 bg-white border border-brand-500 rounded-xl px-2 py-0.5 shadow-xs">
      <input
        type="text"
        value={val}
        onChange={(e) => setVal(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            commit();
          } else if (e.key === 'Escape') {
            setOpen(false);
          }
        }}
        placeholder={placeholder}
        className="w-28 sm:w-36 text-xs outline-none py-1 text-slate-800"
        autoFocus
      />
      <button
        type="button"
        onClick={commit}
        className="px-2 py-0.5 rounded-lg bg-brand-600 text-white text-[11px] font-bold"
      >
        加入
      </button>
      <button
        type="button"
        onClick={() => setOpen(false)}
        className="text-slate-400 hover:text-slate-600 p-0.5"
      >
        <X className="w-3 h-3" />
      </button>
    </span>
  );
}

export default function ActivityModal({
  initialData,
  defaultDate,
  staffList,
  settings,
  onAddCustomOption,
  onSave,
  onClose,
}) {
  const allTargets = getAllTargets(settings);
  const allCategories = getAllCategories(settings);
  const allFunds = getAllFunds(settings);
  const allFormats = getAllFormats(settings);
  const today = defaultDate || getTodayStr();
  const [form, setForm] = useState(() => {
    if (initialData) {
      return {
        ...initialData,
        endDate: initialData.endDate || initialData.date || today,
        specificDates: Array.isArray(initialData.specificDates) ? initialData.specificDates : [],
        dateStats: initialData.dateStats && typeof initialData.dateStats === 'object' ? initialData.dateStats : {},
        splitRowsOnExport: initialData.splitRowsOnExport ?? false,
        completionMonth:
          initialData.completionMonth ||
          (initialData.endDate || initialData.date || today).slice(0, 7),
      };
    }
    return {
      id: '',
      staff: staffList[0] || '',
      title: '',
      date: today,
      endDate: today,
      specificDates: [],
      dateStats: {},
      splitRowsOnExport: true,
      startTime: '10:00',
      endTime: '11:30',
      targets: [],
      categories: [],
      funds: ['jcc_elderly'],
      format: 'activity',
      status: 'completed',
      completionMonth: today.slice(0, 7),
      sessions: 1,
      attendees: 0,
      attendanceCount: 0,
      volunteersPlan: 0,
      volunteersCount: 0,
      showOnCalendar: true,
      notes: '',
    };
  });
  const [dateMode, setDateMode] = useState(() =>
    Array.isArray(initialData?.specificDates) && initialData.specificDates.length > 0
      ? 'specific'
      : 'range'
  );
  const [extraDateInput, setExtraDateInput] = useState(today);

  // 當結束日期改變且尚未手動跳離時，同步更新完結月份
  useEffect(() => {
    if (!initialData && form.endDate) {
      setForm((prev) => ({ ...prev, completionMonth: form.endDate.slice(0, 7) }));
    }
  }, [form.endDate, initialData]);

  const toggleArrayItem = (field, key) => {
    setForm((prev) => {
      const current = prev[field] || [];
      const exists = current.includes(key);
      return {
        ...prev,
        [field]: exists ? current.filter((x) => x !== key) : [...current, key],
      };
    });
  };

  const updateDateStat = (dateStr, field, value) => {
    setForm((prev) => {
      const nextDateStats = {
        ...(prev.dateStats || {}),
        [dateStr]: {
          attendees: 0,
          volunteers: 0,
          note: '',
          ...(prev.dateStats?.[dateStr] || {}),
          [field]: value,
        },
      };

      const dates = prev.specificDates || [];
      let totalAttendanceCount = 0;
      let maxDayAttendees = 0;
      let totalVolunteerCount = 0;

      dates.forEach((d) => {
        const entry = nextDateStats[d];
        const a = Number(entry?.attendees) || 0;
        const v = Number(entry?.volunteers) || 0;
        totalAttendanceCount += a;
        if (a > maxDayAttendees) maxDayAttendees = a;
        totalVolunteerCount += v;
      });

      return {
        ...prev,
        dateStats: nextDateStats,
        splitRowsOnExport: true,
        sessions: dates.length || prev.sessions,
        attendanceCount: totalAttendanceCount,
        attendees: maxDayAttendees,
        volunteersCount: totalVolunteerCount,
      };
    });
  };

  const hasJcc = (form.funds || []).includes('jcc_elderly');
  const hasAess = (form.funds || []).includes('adult_edu');
  const hasSwd = (form.funds || []).includes('swd_active');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.title.trim()) {
      alert('請輸入活動名稱');
      return;
    }
    if (!form.staff.trim()) {
      alert('請選擇負責同工');
      return;
    }
    let finalDate = form.date;
    let finalEndDate = form.endDate && form.endDate >= form.date ? form.endDate : form.date;
    let finalSpecificDates = [];

    if (dateMode === 'specific') {
      const sortedDates = [...new Set(form.specificDates || [])].filter(Boolean).sort();
      if (sortedDates.length > 0) {
        finalSpecificDates = sortedDates;
        finalDate = sortedDates[0];
        finalEndDate = sortedDates[sortedDates.length - 1];
      }
    }

    onSave({
      ...form,
      id: form.id || `act-${Date.now()}`,
      title: form.title.trim(),
      staff: form.staff.trim(),
      date: finalDate,
      endDate: finalEndDate,
      specificDates: finalSpecificDates,
      completionMonth: form.completionMonth || finalEndDate.slice(0, 7),
      sessions: Number(form.sessions) || 0,
      attendees: Number(form.attendees) || 0,
      attendanceCount: Number(form.attendanceCount) || 0,
      volunteersPlan: Number(form.volunteersPlan) || 0,
      volunteersCount: Number(form.volunteersCount) || 0,
      updatedAt: new Date().toISOString(),
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-white w-full sm:max-w-2xl rounded-t-3xl sm:rounded-3xl shadow-xl max-h-[93vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              {initialData?.id ? '編輯活動記錄' : '新增活動 / 班組記錄'}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              填寫後自動加入日曆，並於完結月份自動生成 Excel 總表
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-500"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto p-5 space-y-5 flex-1">
          {/* 1. 基本與日曆資料 */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                負責同工 (B欄) *
              </label>
              <select
                value={form.staff}
                onChange={(e) => setForm({ ...form, staff: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 focus:border-brand-600 outline-none bg-white"
              >
                {staffList.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
                {form.staff && !staffList.includes(form.staff) && (
                  <option value={form.staff}>{form.staff}</option>
                )}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">
                活動名稱 (C欄) *
              </label>
              <input
                type="text"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="例如：8月6日(四) 11:30-13:00 (艾草按摩棒) 或 家訪編號"
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 focus:border-brand-600 outline-none"
                required
              />
            </div>
          </div>

          <div className="bg-slate-50 rounded-2xl p-3.5 border border-slate-100 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700">
                  <Calendar className="w-3.5 h-3.5 text-brand-600" />
                  日曆排程設定
                </span>
                <div className="inline-flex rounded-lg bg-slate-200/80 p-0.5 text-[11px] font-semibold">
                  <button
                    type="button"
                    onClick={() => setDateMode('range')}
                    className={`px-2 py-0.5 rounded-md transition ${
                      dateMode === 'range' ? 'bg-white text-brand-700 shadow-2xs' : 'text-slate-600'
                    }`}
                  >
                    單日 / 連續區間
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDateMode('specific');
                      if (!form.specificDates || form.specificDates.length === 0) {
                        setForm((prev) => ({
                          ...prev,
                          specificDates: prev.date ? [prev.date] : [today],
                        }));
                      }
                    }}
                    className={`px-2 py-0.5 rounded-md transition ${
                      dateMode === 'specific' ? 'bg-white text-brand-700 shadow-2xs' : 'text-slate-600'
                    }`}
                  >
                    指定多個日期
                  </button>
                </div>
              </div>
              <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.showOnCalendar}
                  onChange={(e) => setForm({ ...form, showOnCalendar: e.target.checked })}
                  className="rounded text-brand-600"
                />
                顯示於團隊日曆
              </label>
            </div>

            {dateMode === 'specific' ? (
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="date"
                    value={extraDateInput}
                    onChange={(e) => setExtraDateInput(e.target.value)}
                    className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white outline-none focus:border-brand-600"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!extraDateInput) return;
                      setForm((prev) => {
                        const next = [...new Set([...(prev.specificDates || []), extraDateInput])].sort();
                        const nextStats = { ...(prev.dateStats || {}) };
                        if (!nextStats[extraDateInput]) {
                          nextStats[extraDateInput] = { attendees: 0, volunteers: 0, note: '' };
                        }
                        return {
                          ...prev,
                          specificDates: next,
                          dateStats: nextStats,
                          sessions: next.length,
                          date: next[0],
                          endDate: next[next.length - 1],
                          completionMonth: next[next.length - 1].slice(0, 7),
                        };
                      });
                    }}
                    className="px-3 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold inline-flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    加入此上課／活動日
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(form.specificDates || []).map((ds) => (
                    <span
                      key={ds}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-brand-50 border border-brand-200 text-brand-800 text-xs font-semibold"
                    >
                      {ds}
                      <button
                        type="button"
                        onClick={() =>
                          setForm((prev) => {
                            const nextDates = (prev.specificDates || []).filter((x) => x !== ds);
                            const nextStats = { ...(prev.dateStats || {}) };
                            delete nextStats[ds];
                            let totalAtt = 0;
                            let maxAtt = 0;
                            let totalVol = 0;
                            nextDates.forEach((d) => {
                              const a = Number(nextStats[d]?.attendees) || 0;
                              const v = Number(nextStats[d]?.volunteers) || 0;
                              totalAtt += a;
                              if (a > maxAtt) maxAtt = a;
                              totalVol += v;
                            });
                            return {
                              ...prev,
                              specificDates: nextDates,
                              dateStats: nextStats,
                              sessions: nextDates.length || 1,
                              ...(Object.keys(nextStats).length > 0
                                ? { attendanceCount: totalAtt, attendees: maxAtt, volunteersCount: totalVol }
                                : {}),
                            };
                          })
                        }
                        className="text-brand-500 hover:text-rose-600"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                  {(!form.specificDates || form.specificDates.length === 0) && (
                    <span className="text-[11px] text-slate-400">請選擇並加入上課／活動日期（日曆只會在這些日期顯示）</span>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">開始時間</label>
                    <input
                      type="time"
                      value={form.startTime}
                      onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white outline-none focus:border-brand-600"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">結束時間</label>
                    <input
                      type="time"
                      value={form.endTime}
                      onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white outline-none focus:border-brand-600"
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">開始日期</label>
                  <input
                    type="date"
                    value={form.date}
                    onChange={(e) => {
                      const nextDate = e.target.value;
                      setForm((prev) => ({
                        ...prev,
                        date: nextDate,
                        endDate: prev.endDate < nextDate ? nextDate : prev.endDate,
                      }));
                    }}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white outline-none focus:border-brand-600"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">結束日期</label>
                  <input
                    type="date"
                    value={form.endDate}
                    min={form.date}
                    onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white outline-none focus:border-brand-600"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">開始時間</label>
                  <input
                    type="time"
                    value={form.startTime}
                    onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white outline-none focus:border-brand-600"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">結束時間</label>
                  <input
                    type="time"
                    value={form.endTime}
                    onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white outline-none focus:border-brand-600"
                  />
                </div>
              </div>
            )}
          </div>

          {/* 2. 基金選擇（連動色系提示） */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-bold text-slate-800">基金（可複選／可自訂新增）</label>
              <span className="inline-flex items-center gap-1 text-[11px] text-brand-700">
                <Sparkles className="w-3 h-3" />
                勾選基金會自動高亮對應欄位
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {allFunds.map((f) => {
                const active = (form.funds || []).includes(f.key);
                return (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => toggleArrayItem('funds', f.key)}
                    className={`px-2.5 py-1.5 rounded-xl text-xs font-medium border transition inline-flex items-center gap-1 ${
                      active
                        ? `${f.badgeClass || 'bg-teal-100 text-teal-800 border-teal-200'} ring-2 ring-offset-1 ring-brand-500/40 font-bold`
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {active && <Check className="w-3 h-3" />}
                    {f.label}
                  </button>
                );
              })}
              <QuickAddChip
                placeholder="輸入新基金名稱"
                onAdd={(label) => {
                  const newKey = onAddCustomOption('customFunds', label);
                  if (newKey) toggleArrayItem('funds', newKey);
                }}
              />
            </div>
          </div>

          {/* 3. 活動對象 */}
          <div>
            <label className="block text-xs font-bold text-slate-800 mb-1.5">
              活動對象（可複選／可自訂新增）
            </label>
            <div className="flex flex-wrap gap-1.5">
              {allTargets.map((t) => {
                const active = (form.targets || []).includes(t.key);
                const highlight =
                  (t.group === 'jcc' && hasJcc) ||
                  (t.group === 'aess' && hasAess) ||
                  (t.group === 'swd' && hasSwd);

                let highlightRing = 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50';
                if (active) {
                  highlightRing = 'bg-brand-600 text-white border-brand-600 font-semibold';
                } else if (highlight) {
                  if (t.group === 'jcc') highlightRing = 'bg-emerald-50 border-emerald-400 text-emerald-800';
                  if (t.group === 'aess') highlightRing = 'bg-sky-50 border-sky-400 text-sky-800';
                  if (t.group === 'swd') highlightRing = 'bg-orange-50 border-orange-400 text-orange-800';
                }

                return (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => toggleArrayItem('targets', t.key)}
                    className={`px-2.5 py-1.5 rounded-xl text-xs border transition inline-flex items-center gap-1 ${highlightRing}`}
                  >
                    {active && <Check className="w-3 h-3" />}
                    {t.label}
                  </button>
                );
              })}
              <QuickAddChip
                placeholder="輸入新活動對象"
                onAdd={(label) => {
                  const newKey = onAddCustomOption('customTargets', label);
                  if (newKey) toggleArrayItem('targets', newKey);
                }}
              />
            </div>
          </div>

          {/* 4. 活動類別 */}
          <div
            className={`p-3 rounded-2xl border transition ${
              hasJcc ? 'bg-emerald-50/70 border-emerald-300' : 'bg-slate-50/70 border-slate-200'
            }`}
          >
            <label className="block text-xs font-bold text-slate-800 mb-1.5">
              活動類別（樂載耆蹤適用，可複選／可自訂新增）
            </label>
            <div className="flex flex-wrap gap-1.5">
              {allCategories.map((c) => {
                const active = (form.categories || []).includes(c.key);
                return (
                  <button
                    key={c.key}
                    type="button"
                    onClick={() => toggleArrayItem('categories', c.key)}
                    className={`px-3 py-1.5 rounded-xl text-xs border transition inline-flex items-center gap-1 ${
                      active
                        ? 'bg-emerald-600 text-white border-emerald-600 font-semibold'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-emerald-50'
                    }`}
                  >
                    {active && <Check className="w-3 h-3" />}
                    {c.label}
                  </button>
                );
              })}
              <QuickAddChip
                placeholder="輸入新活動類別"
                onAdd={(label) => {
                  const newKey = onAddCustomOption('customCategories', label);
                  if (newKey) toggleArrayItem('categories', newKey);
                }}
              />
            </div>
          </div>

          {/* 5. 活動形式、活動狀況與完結月份 */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1.5">活動形式</label>
              <div className="flex flex-wrap gap-1.5">
                {allFormats.map((fmt) => (
                  <button
                    key={fmt.key}
                    type="button"
                    onClick={() => setForm({ ...form, format: fmt.key })}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                      form.format === fmt.key
                        ? 'bg-brand-600 text-white border-brand-600'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {fmt.label}
                  </button>
                ))}
                <QuickAddChip
                  placeholder="新形式"
                  onAdd={(label) => {
                    const newKey = onAddCustomOption('customFormats', label);
                    if (newKey) setForm((prev) => ({ ...prev, format: newKey }));
                  }}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1.5">活動狀況 (AM–AN)</label>
              <div className="grid grid-cols-2 gap-1.5">
                {ACTIVITY_STATUSES.map((st) => (
                  <button
                    key={st.key}
                    type="button"
                    onClick={() => setForm({ ...form, status: st.key })}
                    className={`py-2 rounded-xl text-xs font-semibold border transition ${
                      form.status === st.key
                        ? st.key === 'completed'
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-amber-500 text-white border-amber-500'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1.5">
                完結月份（計入總表）
              </label>
              <input
                type="month"
                value={form.completionMonth}
                onChange={(e) => setForm({ ...form, completionMonth: e.target.value })}
                className="w-full px-3 py-1.5 text-sm rounded-xl border border-slate-200 focus:border-brand-600 outline-none bg-white"
              />
              <p className="text-[10px] text-slate-500 mt-1">
                系統只會將「完結」活動計入此月份總表
              </p>
            </div>
          </div>

          {/* 6. 分日點名／報數（多日活動自動出現） */}
          {dateMode === 'specific' && (form.specificDates || []).length > 1 && (
            <div className="bg-brand-50/60 border border-brand-200 rounded-2xl p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-1">
                <span className="text-xs font-bold text-brand-800">
                  各日期分日報數（填寫後自動加總至下方總節數與總人次）
                </span>
                <span className="text-[11px] text-brand-700 font-semibold">
                  共 {form.specificDates.length} 日
                </span>
              </div>
              <div className="space-y-1.5">
                {form.specificDates.map((ds, idx) => {
                  const st = form.dateStats?.[ds] || { attendees: '', volunteers: '', note: '' };
                  return (
                    <div
                      key={`stat-${ds}`}
                      className="grid grid-cols-12 gap-2 items-center bg-white rounded-xl p-2 border border-brand-100"
                    >
                      <div className="col-span-4 sm:col-span-3 text-xs font-bold text-slate-700">
                        第{idx + 1}日・{ds.slice(5)}
                      </div>
                      <div className="col-span-4 sm:col-span-3">
                        <input
                          type="number"
                          min="0"
                          placeholder="出席人數"
                          value={st.attendees ?? ''}
                          onChange={(e) => updateDateStat(ds, 'attendees', e.target.value)}
                          className="w-full px-2 py-1 text-xs rounded-lg border border-slate-200 focus:border-brand-600 outline-none text-center font-semibold"
                        />
                      </div>
                      <div className="col-span-4 sm:col-span-3">
                        <input
                          type="number"
                          min="0"
                          placeholder="義工人次"
                          value={st.volunteers ?? ''}
                          onChange={(e) => updateDateStat(ds, 'volunteers', e.target.value)}
                          className="w-full px-2 py-1 text-xs rounded-lg border border-slate-200 focus:border-brand-600 outline-none text-center"
                        />
                      </div>
                      <div className="col-span-12 sm:col-span-3">
                        <input
                          type="text"
                          placeholder="當日備註(選填)"
                          value={st.note ?? ''}
                          onChange={(e) => updateDateStat(ds, 'note', e.target.value)}
                          className="w-full px-2 py-1 text-xs rounded-lg border border-slate-200 focus:border-brand-600 outline-none"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
              <label className="flex items-center gap-2 pt-1 text-xs font-semibold text-brand-900 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(form.splitRowsOnExport)}
                  onChange={(e) => setForm({ ...form, splitRowsOnExport: e.target.checked })}
                  className="rounded text-brand-600"
                />
                匯出 Excel 總表時，按日期拆成獨立行（例如：12月3日 09:30-12:30 活動名稱）
              </label>
              <p className="text-[11px] text-slate-500">
                提示：勾選後，每一日會獨立佔總表一行（各計 1 節及當日人數）；如屬多堂合併報數的課程（如 4 堂計 1 行），取消勾選即可。
              </p>
            </div>
          )}

          {/* 7. 統計數字 (AO–AS) */}
          <div>
            <label className="block text-xs font-bold text-slate-800 mb-2">
              出席及義工統計數字 (AO–AS 欄)
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              {[
                { key: 'sessions', label: '活動總節數' },
                { key: 'attendees', label: '出席總人數' },
                { key: 'attendanceCount', label: '出席總人次' },
                { key: 'volunteersPlan', label: '策劃義工人數' },
                { key: 'volunteersCount', label: '出席義工人次' },
              ].map((num) => (
                <div key={num.key} className="bg-amber-50/60 border border-amber-200/70 rounded-xl p-2">
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1 truncate">
                    {num.label}
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form[num.key]}
                    onChange={(e) => setForm({ ...form, [num.key]: e.target.value })}
                    className="w-full px-2 py-1 text-sm font-bold text-center rounded-lg border border-slate-200 bg-white focus:border-brand-600 outline-none"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* 7. 備註 */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">地點 / 備註（不影響 Excel 總表）</label>
            <input
              type="text"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="例如：中心活動室、天悅邨廣場、備忘事項"
              className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 focus:border-brand-600 outline-none"
            />
          </div>
        </form>

        <div className="px-5 py-3.5 border-t border-slate-100 bg-slate-50 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-600 hover:bg-slate-50"
          >
            取消
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            className="px-5 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold shadow-sm"
          >
            {initialData?.id ? '儲存修改' : '儲存並加入記錄'}
          </button>
        </div>
      </div>
    </div>
  );
}
