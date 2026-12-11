import React, { useState } from 'react';
import { Lock, Unlock } from 'lucide-react';

export default function LockScreen({ onUnlock, errorMessage }) {
  const [pin, setPin] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!pin.trim()) return;
    onUnlock(pin.trim());
  };

  return (
    <div className="bg-white rounded-3xl shadow-card border border-slate-100 px-6 py-10 text-center">
      <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600">
        <Lock className="w-7 h-7" />
      </div>

      <h2 className="text-xl font-bold text-slate-900">
        此服務總表已啟用團隊密碼保護
      </h2>

      <p className="text-sm text-slate-500 mt-3 leading-relaxed max-w-md mx-auto">
        為保障辦公室內部日程與長者服務私隱，請先輸入團隊存取碼 (Team PIN) 以查看及管理活動記錄與日曆。密碼只暫存於目前分頁，關閉視窗即自動清除。
      </p>

      <form onSubmit={handleSubmit} className="mt-6 max-w-sm mx-auto space-y-3">
        <input
          type="password"
          inputMode="numeric"
          value={pin}
          onChange={(e) => setPin(e.target.value)}
          placeholder="請輸入團隊存取碼 (Team PIN)"
          className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-brand-600 focus:ring-2 focus:ring-brand-100 outline-none text-center text-base tracking-widest transition"
          autoFocus
        />

        {errorMessage && (
          <p className="text-xs font-medium text-rose-600">{errorMessage}</p>
        )}

        <button
          type="submit"
          className="w-full py-3.5 px-4 rounded-xl bg-brand-600 hover:bg-brand-700 active:scale-[0.99] text-white font-semibold text-base flex items-center justify-center gap-2 shadow-sm transition"
        >
          <Unlock className="w-4 h-4" />
          解鎖查看日程及總表
        </button>
      </form>
    </div>
  );
}
