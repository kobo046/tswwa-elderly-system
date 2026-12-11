import React, { useState } from 'react';
import { X, Plus, Trash2, Link2, CheckCircle2, AlertCircle, Download, Upload, Shield } from 'lucide-react';
import { gasRequest } from '../services/storage.js';

export default function SettingsModal({
  settings,
  onSaveSettings,
  onClose,
  onExportBackup,
  onImportBackup,
  onResetSample,
}) {
  const [form, setForm] = useState({ ...settings });
  const [newStaff, setNewStaff] = useState('');
  const [customDraft, setCustomDraft] = useState({
    customTargets: '',
    customCategories: '',
    customFunds: '',
    customFormats: '',
  });
  const [testState, setTestState] = useState(null); // { ok, msg }
  const [testing, setTesting] = useState(false);

  const handleAddCustom = (field) => {
    const label = (customDraft[field] || '').trim();
    if (!label) return;
    const list = form[field] || [];
    if (list.some((x) => x.label === label)) {
      setCustomDraft({ ...customDraft, [field]: '' });
      return;
    }
    const item = {
      key: `custom_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      label,
      fill: 'FFFFFF99',
      badgeClass: 'bg-teal-100 text-teal-800 border-teal-200',
      dotColor: '#14b8a6',
      group: 'general',
    };
    setForm({ ...form, [field]: [...list, item] });
    setCustomDraft({ ...customDraft, [field]: '' });
  };

  const handleRemoveCustom = (field, key) => {
    setForm({ ...form, [field]: (form[field] || []).filter((x) => x.key !== key) });
  };

  const handleAddStaff = () => {
    const trimmed = newStaff.trim();
    if (!trimmed) return;
    if (form.staffList.includes(trimmed)) {
      setNewStaff('');
      return;
    }
    setForm({ ...form, staffList: [...form.staffList, trimmed] });
    setNewStaff('');
  };

  const handleRemoveStaff = (name) => {
    setForm({ ...form, staffList: form.staffList.filter((s) => s !== name) });
  };

  const handleTestGas = async () => {
    if (!form.gasUrl.trim()) {
      setTestState({ ok: false, msg: '請先貼上 Google Apps Script 網頁應用程式網址' });
      return;
    }
    setTesting(true);
    setTestState(null);
    const res = await gasRequest(form.gasUrl.trim(), 'ping', {}, form.teamPin);
    setTesting(false);
    if (res.ok) {
      setTestState({ ok: true, msg: '連線成功！已與 Google Sheet 總表連通。' });
    } else {
      setTestState({ ok: false, msg: `連線失敗：${res.error || '請檢查網址及存取權限'}` });
    }
  };

  const handleFileImport = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        onImportBackup(parsed);
        alert('已成功匯入備份資料！');
      } catch {
        alert('檔案格式無效，請選擇本系統匯出的 JSON 備份檔。');
      }
    };
    reader.readAsText(file);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSaveSettings({
      ...form,
      gasUrl: form.gasUrl.trim(),
      teamPin: form.teamPin.trim() || '1234',
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl shadow-xl max-h-[92vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <h3 className="text-base font-bold text-slate-900">總表與系統設定</h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-500"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto p-5 space-y-5 flex-1">
          {/* 同工名單管理（可自由增減） */}
          <section>
            <label className="block text-sm font-bold text-slate-800 mb-1.5">
              同工名單（可自由增減）
            </label>
            <p className="text-xs text-slate-500 mb-2.5">
              新增活動及請假時可從此名單快速選擇，亦支援代號（如 S、H、T、F）或全名。
            </p>
            <div className="flex gap-2 mb-2.5">
              <input
                type="text"
                value={newStaff}
                onChange={(e) => setNewStaff(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddStaff();
                  }
                }}
                placeholder="輸入新同工代號或姓名，例如：M 或 陳姑娘"
                className="flex-1 px-3 py-2 text-sm rounded-xl border border-slate-200 focus:border-brand-600 outline-none"
              />
              <button
                type="button"
                onClick={handleAddStaff}
                className="px-3.5 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold inline-flex items-center gap-1"
              >
                <Plus className="w-4 h-4" />
                新增
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {form.staffList.map((name) => (
                <span
                  key={name}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-slate-800 text-xs font-semibold"
                >
                  {name}
                  <button
                    type="button"
                    onClick={() => handleRemoveStaff(name)}
                    className="text-slate-400 hover:text-rose-600"
                    title="移除同工"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </span>
              ))}
              {form.staffList.length === 0 && (
                <span className="text-xs text-slate-400">尚未設定同工，請新增至少一位。</span>
              )}
            </div>
          </section>

          {/* 自訂選項管理（活動對象／活動類別／基金／活動形式） */}
          <section className="pt-4 border-t border-slate-100 space-y-3">
            <div>
              <label className="block text-sm font-bold text-slate-800">
                自訂選項管理（會自動加入表單及匯出 Excel 總表）
              </label>
              <p className="text-xs text-slate-500 mt-0.5">
                除了內建標準欄位外，你亦可在此管理自行新增的項目（或在新增活動時直接點「＋ 新增」）。
              </p>
            </div>
            {[
              { field: 'customTargets', title: '自訂活動對象', placeholder: '例如：照顧者、獨居長者' },
              { field: 'customFunds', title: '自訂基金項目', placeholder: '例如：家職共創計劃' },
              { field: 'customCategories', title: '自訂活動類別', placeholder: '例如：電話慰問、健康檢查' },
              { field: 'customFormats', title: '自訂活動形式', placeholder: '例如：講座、工作坊' },
            ].map(({ field, title, placeholder }) => (
              <div key={field} className="bg-slate-50 rounded-2xl p-3 border border-slate-100">
                <div className="text-xs font-bold text-slate-700 mb-1.5">{title}</div>
                <div className="flex gap-1.5 mb-2">
                  <input
                    type="text"
                    value={customDraft[field]}
                    onChange={(e) => setCustomDraft({ ...customDraft, [field]: e.target.value })}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddCustom(field);
                      }
                    }}
                    placeholder={placeholder}
                    className="flex-1 px-2.5 py-1.5 text-xs rounded-xl border border-slate-200 bg-white outline-none focus:border-brand-600"
                  />
                  <button
                    type="button"
                    onClick={() => handleAddCustom(field)}
                    className="px-3 py-1.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold"
                  >
                    新增
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(form[field] || []).map((item) => (
                    <span
                      key={item.key}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-slate-200 text-xs font-medium text-slate-700"
                    >
                      {item.label}
                      <button
                        type="button"
                        onClick={() => handleRemoveCustom(field, item.key)}
                        className="text-slate-400 hover:text-rose-600"
                        title="移除"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                  {(form[field] || []).length === 0 && (
                    <span className="text-[11px] text-slate-400">暫無自訂項目（使用標準總表欄位）</span>
                  )}
                </div>
              </div>
            ))}
          </section>

          {/* 團隊存取碼保護 */}
          <section className="pt-4 border-t border-slate-100">
            <div className="flex items-center justify-between mb-2">
              <span className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-800">
                <Shield className="w-4 h-4 text-brand-600" />
                團隊存取碼保護 (Team PIN)
              </span>
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.requirePin}
                  onChange={(e) => setForm({ ...form, requirePin: e.target.checked })}
                  className="rounded text-brand-600 focus:ring-brand-500"
                />
                啟用解鎖畫面
              </label>
            </div>
            <input
              type="text"
              value={form.teamPin}
              onChange={(e) => setForm({ ...form, teamPin: e.target.value })}
              placeholder="設定團隊存取碼（預設 1234）"
              className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 focus:border-brand-600 outline-none"
            />
          </section>

          {/* Google Sheet 雲端連線設定 */}
          <section className="pt-4 border-t border-slate-100">
            <label className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-800 mb-1">
              <Link2 className="w-4 h-4 text-emerald-600" />
              Google Sheet 雲端同步（選填，多人共用建議設定）
            </label>
            <p className="text-xs text-slate-500 mb-2 leading-relaxed">
              留空即使用「本機即時模式」；如要團隊多人即時同步，請依專案內 <code>google-apps-script/部署教學.md</code> 部署後，把 Web App 網址貼到下方：
            </p>
            <div className="flex gap-2">
              <input
                type="url"
                value={form.gasUrl}
                onChange={(e) => setForm({ ...form, gasUrl: e.target.value })}
                placeholder="https://script.google.com/macros/s/.../exec"
                className="flex-1 px-3 py-2 text-xs rounded-xl border border-slate-200 focus:border-brand-600 outline-none"
              />
              <button
                type="button"
                onClick={handleTestGas}
                disabled={testing}
                className="px-3 py-2 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold shrink-0"
              >
                {testing ? '測試中...' : '測試連線'}
              </button>
            </div>
            {testState && (
              <div
                className={`mt-2 p-2.5 rounded-xl text-xs flex items-center gap-1.5 ${
                  testState.ok ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-700'
                }`}
              >
                {testState.ok ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
                <span>{testState.msg}</span>
              </div>
            )}
          </section>

          {/* 系統標題 */}
          <section className="pt-4 border-t border-slate-100 space-y-2.5">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">網頁系統標題</label>
              <input
                type="text"
                value={form.orgTitle}
                onChange={(e) => setForm({ ...form, orgTitle: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 focus:border-brand-600 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Excel 總表頂部標題（A1 儲存格）</label>
              <input
                type="text"
                value={form.sheetTitle}
                onChange={(e) => setForm({ ...form, sheetTitle: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 focus:border-brand-600 outline-none"
              />
            </div>
          </section>

          {/* 資料備份與還原 */}
          <section className="pt-4 border-t border-slate-100">
            <label className="block text-sm font-bold text-slate-800 mb-2">資料備份與示範資料</label>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onExportBackup}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Download className="w-3.5 h-3.5" />
                匯出 JSON 備份
              </button>
              <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                匯入 JSON 備份
                <input type="file" accept=".json" onChange={handleFileImport} className="hidden" />
              </label>
              <button
                type="button"
                onClick={() => {
                  if (window.confirm('確定要重設為 2026年8月示範資料嗎？目前本機資料會被覆蓋。')) {
                    onResetSample();
                    onClose();
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-amber-200 bg-amber-50 text-xs font-medium text-amber-800 hover:bg-amber-100"
              >
                載入示範資料
              </button>
            </div>
          </section>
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
            儲存設定
          </button>
        </div>
      </div>
    </div>
  );
}
