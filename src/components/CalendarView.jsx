import React, { useState, useMemo } from 'react';
import { ChevronLeft, ChevronRight, Plus, CalendarPlus, Clock } from 'lucide-react';
import { getFundMeta, getLeaveTypeMeta } from '../constants/schema.js';

const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六'];

function toDateStr(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

function getMonthGrid(year, monthIdx) {
  const firstDay = new Date(year, monthIdx, 1);
  const startOffset = firstDay.getDay();
  const gridStart = new Date(year, monthIdx, 1 - startOffset);
  const days = [];
  for (let i = 0; i < 42; i++) {
    const d = new Date(gridStart);
    d.setDate(gridStart.getDate() + i);
    days.push({
      date: d,
      dateStr: toDateStr(d),
      inMonth: d.getMonth() === monthIdx,
    });
  }
  return days;
}

function getWeekDays(anchorDateStr) {
  const [y, m, day] = anchorDateStr.split('-').map(Number);
  const base = new Date(y, m - 1, day);
  const sunday = new Date(base);
  sunday.setDate(base.getDate() - base.getDay());
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(sunday);
    d.setDate(sunday.getDate() + i);
    return { date: d, dateStr: toDateStr(d), inMonth: true };
  });
}

export default function CalendarView({
  activities,
  leaves,
  staffList,
  settings,
  selectedMonth,
  onChangeMonth,
  onSelectActivity,
  onQuickAddActivity,
  onQuickAddLeave,
}) {
  const todayStr = toDateStr(new Date());
  const [mode, setMode] = useState('month'); // 'month' | 'week'
  const [selectedDate, setSelectedDate] = useState(() => todayStr);
  const [staffFilter, setStaffFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL'); // ALL | ACTIVITY | LEAVE

  const jumpToToday = () => {
    const nowStr = toDateStr(new Date());
    setSelectedDate(nowStr);
    onChangeMonth(nowStr.slice(0, 7));
  };

  const [year, monthNum] = selectedMonth.split('-').map(Number);
  const monthIdx = monthNum - 1;

  const days = useMemo(() => {
    if (mode === 'week') return getWeekDays(selectedDate);
    return getMonthGrid(year, monthIdx);
  }, [mode, year, monthIdx, selectedDate]);

  // 將活動與請假對應到每一天
  const eventsByDate = useMemo(() => {
    const map = {};
    const addToDay = (dateStr, item) => {
      if (!map[dateStr]) map[dateStr] = [];
      map[dateStr].push(item);
    };

    const visibleDateSet = new Set(days.map((d) => d.dateStr));

    if (typeFilter !== 'LEAVE') {
      activities.forEach((act) => {
        if (act.showOnCalendar === false) return;
        if (staffFilter !== 'ALL' && act.staff !== staffFilter) return;

        // 若有指定不連續日期（例如 10/10、17/10、24/10、31/10），只顯示於該些日期
        if (Array.isArray(act.specificDates) && act.specificDates.length > 0) {
          act.specificDates.forEach((ds) => {
            if (visibleDateSet.has(ds)) {
              addToDay(ds, { kind: 'activity', data: act });
            }
          });
          return;
        }

        const start = act.date;
        const end = act.endDate || act.date;
        if (!start) return;
        days.forEach(({ dateStr }) => {
          if (dateStr >= start && dateStr <= end && visibleDateSet.has(dateStr)) {
            addToDay(dateStr, { kind: 'activity', data: act });
          }
        });
      });
    }

    if (typeFilter !== 'ACTIVITY') {
      leaves.forEach((lv) => {
        if (staffFilter !== 'ALL' && lv.staff !== staffFilter) return;
        const start = lv.startDate;
        const end = lv.endDate || lv.startDate;
        if (!start) return;
        days.forEach(({ dateStr }) => {
          if (dateStr >= start && dateStr <= end && visibleDateSet.has(dateStr)) {
            addToDay(dateStr, { kind: 'leave', data: lv });
          }
        });
      });
    }

    return map;
  }, [activities, leaves, days, staffFilter, typeFilter]);

  const shiftPeriod = (delta) => {
    if (mode === 'month') {
      const next = new Date(year, monthIdx + delta, 1);
      const nextMonth = `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}`;
      onChangeMonth(nextMonth);
      setSelectedDate(`${nextMonth}-01`);
    } else {
      const [y, m, d] = selectedDate.split('-').map(Number);
      const next = new Date(y, m - 1, d + delta * 7);
      const str = toDateStr(next);
      setSelectedDate(str);
      onChangeMonth(str.slice(0, 7));
    }
  };

  const selectedDayEvents = eventsByDate[selectedDate] || [];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
      {/* 左側：月曆／週曆主體（電腦版佔 8 欄） */}
      <div className="lg:col-span-8 bg-white rounded-3xl shadow-card border border-slate-100 p-4 lg:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => shiftPeriod(-1)}
              className="p-1.5 rounded-xl border border-slate-200 hover:bg-slate-50"
            >
              <ChevronLeft className="w-4 h-4 text-slate-600" />
            </button>
            <h2 className="text-base font-bold text-slate-900 min-w-[115px] text-center">
              {year}年 {monthNum}月
            </h2>
            <button
              type="button"
              onClick={() => shiftPeriod(1)}
              className="p-1.5 rounded-xl border border-slate-200 hover:bg-slate-50"
            >
              <ChevronRight className="w-4 h-4 text-slate-600" />
            </button>
            <button
              type="button"
              onClick={jumpToToday}
              className="ml-1 px-2.5 py-1 rounded-xl border border-brand-200 bg-brand-50 hover:bg-brand-100 text-brand-700 text-xs font-bold transition"
            >
              今日
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <div className="inline-flex rounded-xl bg-slate-100 p-0.5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setMode('week')}
                className={`px-2.5 py-1 rounded-lg transition ${
                  mode === 'week' ? 'bg-white text-brand-700 shadow-xs' : 'text-slate-600'
                }`}
              >
                週曆
              </button>
              <button
                type="button"
                onClick={() => setMode('month')}
                className={`px-2.5 py-1 rounded-lg transition ${
                  mode === 'month' ? 'bg-white text-brand-700 shadow-xs' : 'text-slate-600'
                }`}
              >
                月曆
              </button>
            </div>
          </div>
        </div>

        {/* 篩選列 */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            value={staffFilter}
            onChange={(e) => setStaffFilter(e.target.value)}
            className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white outline-none font-medium text-slate-700"
          >
            <option value="ALL">全部同工</option>
            {staffList.map((s) => (
              <option key={s} value={s}>
                同工：{s}
              </option>
            ))}
          </select>

          <div className="inline-flex rounded-xl border border-slate-200 overflow-hidden bg-white">
            {[
              { id: 'ALL', label: '全部' },
              { id: 'ACTIVITY', label: '班組活動' },
              { id: 'LEAVE', label: '請假外出' },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setTypeFilter(opt.id)}
                className={`px-2.5 py-1.5 font-medium transition ${
                  typeFilter === opt.id
                    ? 'bg-brand-600 text-white'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* 星期標題 */}
        <div className="grid grid-cols-7 text-center text-[11px] font-bold text-slate-400 pt-1">
          {WEEKDAYS.map((w, idx) => (
            <div key={w} className={idx === 0 || idx === 6 ? 'text-rose-400' : ''}>
              週{w}
            </div>
          ))}
        </div>

        {/* 日期格子 */}
        <div className="grid grid-cols-7 gap-1">
          {days.map(({ date, dateStr, inMonth }) => {
            const list = eventsByDate[dateStr] || [];
            const isSelected = dateStr === selectedDate;
            const isToday = dateStr === todayStr;
            return (
              <button
                key={dateStr}
                type="button"
                onClick={() => setSelectedDate(dateStr)}
                className={`min-h-[68px] sm:min-h-[82px] lg:min-h-[104px] p-1 lg:p-1.5 rounded-xl border text-left flex flex-col transition ${
                  isSelected
                    ? 'border-brand-600 bg-brand-50/70 ring-1 ring-brand-500'
                    : isToday
                    ? 'border-rose-400 bg-rose-50/50 ring-1 ring-rose-300'
                    : inMonth
                    ? 'border-slate-100 bg-white hover:bg-slate-50'
                    : 'border-transparent bg-slate-50/60 opacity-45'
                }`}
              >
                <div className="flex items-center justify-between w-full mb-1">
                  <span
                    className={`text-[11px] font-bold ${
                      isToday
                        ? 'inline-flex items-center justify-center w-5 h-5 rounded-full bg-rose-500 text-white'
                        : isSelected
                        ? 'text-brand-700'
                        : 'text-slate-700'
                    }`}
                  >
                    {date.getDate()}
                  </span>
                  {isToday && (
                    <span className="px-1.5 py-0.5 rounded-md bg-rose-100 text-rose-700 text-[9px] font-extrabold leading-none">
                      今日
                    </span>
                  )}
                </div>

                <div className="space-y-0.5 w-full overflow-hidden">
                  {list.slice(0, 3).map((ev, i) => {
                    if (ev.kind === 'leave') {
                      const meta = getLeaveTypeMeta(ev.data.leaveType);
                      return (
                        <div
                          key={`l-${i}`}
                          className={`text-[10px] leading-tight px-1 py-0.5 rounded truncate font-semibold ${meta.badgeClass}`}
                        >
                          {ev.data.staff} {meta.shortLabel || ev.data.leaveType}
                        </div>
                      );
                    }
                    const fund = getFundMeta((ev.data.funds || [])[0], settings);
                    return (
                      <div
                        key={`a-${i}`}
                        className={`text-[10px] leading-tight px-1 py-0.5 rounded truncate font-medium ${fund.badgeClass}`}
                      >
                        {ev.data.staff}·{ev.data.title}
                      </div>
                    );
                  })}
                  {list.length > 3 && (
                    <div className="text-[10px] text-slate-400 font-semibold pl-1">
                      +{list.length - 3} 項
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 右側：選定日期詳細日程（電腦版固定在右側佔 4 欄，手機版在下方） */}
      <div className="lg:col-span-4 lg:sticky lg:top-6 bg-white rounded-3xl shadow-card border border-slate-100 p-4 lg:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
            <span>{selectedDate}</span>
            {selectedDate === todayStr && (
              <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[11px] font-bold">
                今日
              </span>
            )}
            <span>當日日程（{selectedDayEvents.length} 項）</span>
          </h3>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => onQuickAddActivity(selectedDate)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-brand-600 text-white text-xs font-semibold"
            >
              <Plus className="w-3.5 h-3.5" />
              加活動
            </button>
            <button
              type="button"
              onClick={() => onQuickAddLeave(selectedDate)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-purple-50 text-purple-800 border border-purple-200 text-xs font-semibold"
            >
              <CalendarPlus className="w-3.5 h-3.5" />
              加請假
            </button>
          </div>
        </div>

        {selectedDayEvents.length === 0 ? (
          <p className="text-xs text-slate-400 text-center py-6">當日暫無排程</p>
        ) : (
          <div className="space-y-2">
            {selectedDayEvents.map((ev, idx) => {
              if (ev.kind === 'leave') {
                const meta = getLeaveTypeMeta(ev.data.leaveType);
                return (
                  <div
                    key={`detail-lv-${idx}`}
                    className="p-3 rounded-2xl border border-purple-100 bg-purple-50/50 flex items-center justify-between gap-2"
                  >
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded-md bg-slate-800 text-white text-[11px] font-bold">
                          {ev.data.staff}
                        </span>
                        <span className={`px-2 py-0.5 rounded-md border text-[11px] font-semibold ${meta.badgeClass}`}>
                          {meta.label}
                        </span>
                        <span className="text-xs text-slate-600">{ev.data.period}</span>
                      </div>
                      {ev.data.notes && (
                        <p className="text-xs text-slate-500 mt-1">{ev.data.notes}</p>
                      )}
                    </div>
                  </div>
                );
              }

              const act = ev.data;
              const fund = getFundMeta((act.funds || [])[0], settings);
              const dayStat = act.dateStats?.[selectedDate];
              return (
                <button
                  key={`detail-act-${idx}`}
                  type="button"
                  onClick={() => onSelectActivity(act)}
                  className="w-full text-left p-3 rounded-2xl border border-slate-100 hover:border-brand-300 bg-slate-50/50 hover:bg-brand-50/40 transition"
                >
                  <div className="flex items-center gap-1.5 mb-1">
                    <span className="px-2 py-0.5 rounded-md bg-slate-800 text-white text-[11px] font-bold">
                      {act.staff}
                    </span>
                    <span className={`px-2 py-0.5 rounded-md border text-[11px] font-semibold ${fund.badgeClass}`}>
                      {fund.label}
                    </span>
                    {act.startTime && (
                      <span className="inline-flex items-center gap-0.5 text-[11px] text-slate-500 ml-auto">
                        <Clock className="w-3 h-3" />
                        {act.startTime}–{act.endTime}
                      </span>
                    )}
                  </div>
                  <p className="text-sm font-bold text-slate-900">{act.title}</p>
                  {dayStat && (Number(dayStat.attendees) > 0 || Number(dayStat.volunteers) > 0 || dayStat.note) && (
                    <p className="text-xs font-semibold text-brand-700 mt-0.5">
                      當日 ({selectedDate.slice(5)})：出席 {Number(dayStat.attendees) || 0} 人
                      {Number(dayStat.volunteers) > 0 ? `・義工 ${dayStat.volunteers} 人次` : ''}
                      {dayStat.note ? `（${dayStat.note}）` : ''}
                    </p>
                  )}
                  <p className="text-xs text-slate-500 mt-0.5">
                    總計：{act.sessions} 節 ｜ 出席：{act.attendees}人（{act.attendanceCount}人次）
                    {act.notes ? ` ｜ ${act.notes}` : ''}
                  </p>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
