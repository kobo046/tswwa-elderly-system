import React, { useState, useMemo } from 'react';
import { Plus, Trash2, X, CalendarRange } from 'lucide-react';
import { LEAVE_TYPES, LEAVE_PERIODS, getLeaveTypeMeta } from '../constants/schema.js';

function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

export function LeaveModal({ staffList, defaultDate, onSave, onClose }) {
  const baseDate = defaultDate || todayStr();
  const [form, setForm] = useState({
    staff: staffList[0] || '',
    leaveType: 'AL',
    startDate: baseDate,
    endDate: baseDate,
    period: '全日',
    notes: '',
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.staff) {
      alert('請選擇同工');
      return;
    }
    onSave({
      ...form,
      id: `lv-${Date.now()}`,
      endDate: form.endDate >= form.startDate ? form.endDate : form.startDate,
      createdAt: new Date().toISOString(),
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <h3 className="text-base font-bold text-slate-900">登記同工請假 / 外出日程</h3>
          <button type="button" onClick={onClose} className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-500">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">同工 *</label>
              <select
                value={form.staff}
                onChange={(e) => setForm({ ...form, staff: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 bg-white outline-none focus:border-brand-600"
              >
                {staffList.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">類別 *</label>
              <select
                value={form.leaveType}
                onChange={(e) => setForm({ ...form, leaveType: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 bg-white outline-none focus:border-brand-600"
              >
                {LEAVE_TYPES.map((lt) => (
                  <option key={lt.key} value={lt.key}>
                    {lt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">開始日期</label>
              <input
                type="date"
                value={form.startDate}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    startDate: e.target.value,
                    endDate: prev.endDate < e.target.value ? e.target.value : prev.endDate,
                  }))
                }
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 outline-none focus:border-brand-600"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">結束日期</label>
              <input
                type="date"
                value={form.endDate}
                min={form.startDate}
                onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 outline-none focus:border-brand-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">時段</label>
            <div className="grid grid-cols-3 gap-2">
              {LEAVE_PERIODS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setForm({ ...form, period: p })}
                  className={`py-2 rounded-xl text-xs font-semibold border transition ${
                    form.period === p
                      ? 'bg-purple-600 text-white border-purple-600'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">交接 / 備註</label>
            <input
              type="text"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="例如：緊急事項可聯絡同事、外出開會地點"
              className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 outline-none focus:border-brand-600"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-600"
            >
              取消
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-sm font-semibold shadow-sm"
            >
              確認登記
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function LeaveView({ leaves, staffList, onAddLeave, onDeleteLeave }) {
  const [staffFilter, setStaffFilter] = useState('ALL');

  const filtered = useMemo(() => {
    return leaves
      .filter((lv) => staffFilter === 'ALL' || lv.staff === staffFilter)
      .sort((a, b) => (b.startDate || '').localeCompare(a.startDate || ''));
  }, [leaves, staffFilter]);

  return (
    <div className="space-y-3">
      <div className="bg-white rounded-3xl shadow-card border border-slate-100 p-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-slate-900">同工請假與外出記錄</h2>
          <p className="text-xs text-slate-500">所有登記會自動同步顯示於團隊日曆</p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={staffFilter}
            onChange={(e) => setStaffFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs rounded-xl border border-slate-200 bg-white outline-none"
          >
            <option value="ALL">全部同工</option>
            {staffList.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={onAddLeave}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold shadow-sm"
          >
            <Plus className="w-3.5 h-3.5" />
            登記請假
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white rounded-3xl shadow-card border border-slate-100 p-10 text-center text-sm text-slate-500">
          暫無請假或外出記錄
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((lv) => {
            const meta = getLeaveTypeMeta(lv.leaveType);
            return (
              <div
                key={lv.id}
                className="bg-white rounded-2xl shadow-card border border-slate-100 p-4 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 mb-1">
                    <span className="px-2 py-0.5 rounded-lg bg-slate-800 text-white text-xs font-bold">
                      {lv.staff}
                    </span>
                    <span className={`px-2 py-0.5 rounded-lg border text-xs font-semibold ${meta.badgeClass}`}>
                      {meta.label}
                    </span>
                    <span className="px-2 py-0.5 rounded-lg bg-slate-100 text-slate-600 text-xs">
                      {lv.period}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mt-1">
                    <CalendarRange className="w-3.5 h-3.5 text-slate-400" />
                    {lv.startDate}
                    {lv.endDate && lv.endDate !== lv.startDate ? ` 至 ${lv.endDate}` : ''}
                  </div>
                  {lv.notes && <p className="text-xs text-slate-500 mt-1">{lv.notes}</p>}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm('確定要刪除此請假／外出記錄嗎？')) {
                      onDeleteLeave(lv.id);
                    }
                  }}
                  className="p-2 rounded-xl hover:bg-rose-50 text-slate-400 hover:text-rose-600 shrink-0"
                  title="刪除"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
