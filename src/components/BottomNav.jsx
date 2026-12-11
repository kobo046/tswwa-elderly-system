import React from 'react';
import { CalendarDays, ClipboardList, UserMinus, BarChart3 } from 'lucide-react';

const TABS = [
  { id: 'calendar', label: '日曆日程', icon: CalendarDays },
  { id: 'activities', label: '活動清單', icon: ClipboardList },
  { id: 'leaves', label: '請假外出', icon: UserMinus },
  { id: 'reports', label: '月度總表', icon: BarChart3 },
];

export default function BottomNav({ activeTab, onChangeTab, disabled }) {
  return (
    <nav className="lg:hidden fixed bottom-3 left-0 right-0 z-30 px-3 pointer-events-none">
      <div className="max-w-3xl mx-auto bg-white/95 backdrop-blur-md rounded-2xl shadow-nav border border-slate-200/80 p-1.5 grid grid-cols-4 gap-1 pointer-events-auto">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              disabled={disabled}
              onClick={() => onChangeTab(tab.id)}
              className={`flex flex-col items-center justify-center py-2 px-1 rounded-xl text-xs font-semibold transition ${
                isActive
                  ? 'bg-brand-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100'
              } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              <Icon className="w-4 h-4 mb-1" />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
