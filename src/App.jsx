import React, { useState, useEffect, useCallback } from 'react';
import HeaderCard from './components/HeaderCard.jsx';
import DesktopSidebar from './components/DesktopSidebar.jsx';
import LockScreen from './components/LockScreen.jsx';
import BottomNav from './components/BottomNav.jsx';
import CalendarView from './components/CalendarView.jsx';
import ActivityListView from './components/ActivityListView.jsx';
import ActivityModal from './components/ActivityModal.jsx';
import LeaveView, { LeaveModal } from './components/LeaveView.jsx';
import ReportsView from './components/ReportsView.jsx';
import SettingsModal from './components/SettingsModal.jsx';
import {
  loadLocalSettings,
  saveLocalSettings,
  loadLocalData,
  saveLocalActivities,
  saveLocalLeaves,
  isSessionUnlocked,
  setSessionUnlocked,
  gasRequest,
} from './services/storage.js';
import { SAMPLE_ACTIVITIES, SAMPLE_LEAVES } from './data/sampleData.js';
import { downloadMasterExcel } from './services/excelExporter.js';
import { importMasterExcelFile } from './services/excelImporter.js';

function getCurrentMonthStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export default function App() {
  const [settings, setSettings] = useState(() => loadLocalSettings());
  const [activities, setActivities] = useState(() => loadLocalData().activities);
  const [leaves, setLeaves] = useState(() => loadLocalData().leaves);
  const [isUnlocked, setIsUnlocked] = useState(() => {
    const s = loadLocalSettings();
    return !s.requirePin || isSessionUnlocked();
  });
  const [pinError, setPinError] = useState('');
  const [activeTab, setActiveTab] = useState('calendar');
  const [selectedMonth, setSelectedMonth] = useState(() => getCurrentMonthStr());

  // Modals
  const [showSettings, setShowSettings] = useState(false);
  const [editingActivity, setEditingActivity] = useState(null); // null | {} | existing activity
  const [modalDefaultDate, setModalDefaultDate] = useState('');
  const [showLeaveModal, setShowLeaveModal] = useState(false);

  // Cloud Sync
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncStatus, setSyncStatus] = useState('');

  const syncFromCloud = useCallback(async (currentSettings) => {
    if (!currentSettings.gasUrl) return;
    setIsSyncing(true);
    const res = await gasRequest(currentSettings.gasUrl, 'getAll', {}, currentSettings.teamPin);
    setIsSyncing(false);
    if (res.ok) {
      const cloudActs = Array.isArray(res.activities) ? res.activities : [];
      const cloudLeaves = Array.isArray(res.leaves) ? res.leaves : [];
      const localData = loadLocalData();

      // 若 Google Sheet 剛建立仍是空的，自動將本機現有資料（8–10月報表）上傳初始化
      if (cloudActs.length === 0 && localData.activities.length > 0) {
        await gasRequest(
          currentSettings.gasUrl,
          'bulkUpload',
          { activities: localData.activities, leaves: localData.leaves },
          currentSettings.teamPin
        );
      } else {
        setActivities(cloudActs);
        saveLocalActivities(cloudActs);
        setLeaves(cloudLeaves);
        saveLocalLeaves(cloudLeaves);
      }
      if (Array.isArray(res.staffList) && res.staffList.length > 0) {
        const co = res.customOptions || {};
        const merged = {
          ...currentSettings,
          staffList: res.staffList,
          customTargets: Array.isArray(co.customTargets) ? co.customTargets : currentSettings.customTargets,
          customCategories: Array.isArray(co.customCategories) ? co.customCategories : currentSettings.customCategories,
          customFunds: Array.isArray(co.customFunds) ? co.customFunds : currentSettings.customFunds,
          customFormats: Array.isArray(co.customFormats) ? co.customFormats : currentSettings.customFormats,
        };
        setSettings(merged);
        saveLocalSettings(merged);
      }
      setSyncStatus('已連接 Google Sheet 總表');
    } else {
      setSyncStatus(`同步警告：${res.error || '離線'}`);
    }
  }, []);

  useEffect(() => {
    if (isUnlocked && settings.gasUrl) {
      syncFromCloud(settings);
    }
  }, [isUnlocked, settings.gasUrl, syncFromCloud]);

  const handleUnlock = async (enteredPin) => {
    setPinError('');
    if (settings.gasUrl) {
      setIsSyncing(true);
      const res = await gasRequest(settings.gasUrl, 'verifyPin', {}, enteredPin);
      setIsSyncing(false);
      if (res.ok) {
        setSessionUnlocked(true);
        setIsUnlocked(true);
        const updated = { ...settings, teamPin: enteredPin };
        setSettings(updated);
        saveLocalSettings(updated);
        syncFromCloud(updated);
        return;
      }
      setPinError(res.error || '團隊存取碼不正確，請重試');
      return;
    }

    if (enteredPin === settings.teamPin) {
      setSessionUnlocked(true);
      setIsUnlocked(true);
    } else {
      setPinError('團隊存取碼不正確（預設為 1234，可於「總表設定」修改）');
    }
  };

  const handleLock = () => {
    setSessionUnlocked(false);
    setIsUnlocked(false);
  };

  const handleSaveSettings = async (nextSettings) => {
    setSettings(nextSettings);
    saveLocalSettings(nextSettings);
    if (!nextSettings.requirePin) {
      setIsUnlocked(true);
    }
    if (nextSettings.gasUrl) {
      await gasRequest(
        nextSettings.gasUrl,
        'saveSettings',
        {
          staffList: nextSettings.staffList,
          customOptions: {
            customTargets: nextSettings.customTargets || [],
            customCategories: nextSettings.customCategories || [],
            customFunds: nextSettings.customFunds || [],
            customFormats: nextSettings.customFormats || [],
          },
        },
        nextSettings.teamPin
      );
      syncFromCloud(nextSettings);
    }
  };

  const handleSaveActivity = async (act) => {
    setActivities((prev) => {
      const exists = prev.some((x) => x.id === act.id);
      const next = exists ? prev.map((x) => (x.id === act.id ? act : x)) : [act, ...prev];
      saveLocalActivities(next);
      return next;
    });
    if (settings.gasUrl) {
      await gasRequest(settings.gasUrl, 'upsertActivity', act, settings.teamPin);
    }
  };

  const handleDeleteActivity = async (id) => {
    setActivities((prev) => {
      const next = prev.filter((x) => x.id !== id);
      saveLocalActivities(next);
      return next;
    });
    if (settings.gasUrl) {
      await gasRequest(settings.gasUrl, 'deleteActivity', { id }, settings.teamPin);
    }
  };

  const handleToggleComplete = (act) => {
    const nextStatus = act.status === 'completed' ? 'ongoing' : 'completed';
    handleSaveActivity({
      ...act,
      status: nextStatus,
      completionMonth: act.completionMonth || (act.endDate || act.date || selectedMonth).slice(0, 7),
      updatedAt: new Date().toISOString(),
    });
  };

  const handleDuplicateActivity = (act) => {
    setModalDefaultDate(act.date);
    setEditingActivity({
      ...act,
      id: '',
      title: `${act.title} (複製)`,
    });
  };

  const handleSaveLeave = async (leave) => {
    setLeaves((prev) => {
      const next = [leave, ...prev];
      saveLocalLeaves(next);
      return next;
    });
    if (settings.gasUrl) {
      await gasRequest(settings.gasUrl, 'upsertLeave', leave, settings.teamPin);
    }
  };

  const handleDeleteLeave = async (id) => {
    setLeaves((prev) => {
      const next = prev.filter((x) => x.id !== id);
      saveLocalLeaves(next);
      return next;
    });
    if (settings.gasUrl) {
      await gasRequest(settings.gasUrl, 'deleteLeave', { id }, settings.teamPin);
    }
  };

  const handleAddCustomOption = (field, label) => {
    const trimmed = label.trim();
    if (!trimmed) return null;
    const existing = (settings[field] || []).find((x) => x.label === trimmed);
    if (existing) return existing.key;
    const newItem = {
      key: `custom_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      label: trimmed,
      fill: 'FFFFFF99',
      badgeClass: 'bg-teal-100 text-teal-800 border-teal-200',
      dotColor: '#14b8a6',
      group: 'general',
    };
    const nextSettings = {
      ...settings,
      [field]: [...(settings[field] || []), newItem],
    };
    setSettings(nextSettings);
    saveLocalSettings(nextSettings);
    if (nextSettings.gasUrl) {
      gasRequest(
        nextSettings.gasUrl,
        'saveSettings',
        {
          staffList: nextSettings.staffList,
          customOptions: {
            customTargets: nextSettings.customTargets || [],
            customCategories: nextSettings.customCategories || [],
            customFunds: nextSettings.customFunds || [],
            customFormats: nextSettings.customFormats || [],
          },
        },
        nextSettings.teamPin
      );
    }
    return newItem.key;
  };

  const handleQuickExport = async () => {
    const completedInMonth = activities.filter((act) => {
      const m = act.completionMonth || (act.endDate || act.date || '').slice(0, 7);
      return m === selectedMonth && act.status === 'completed';
    });
    await downloadMasterExcel(completedInMonth, selectedMonth, settings.sheetTitle, settings);
  };

  const handleExportBackup = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      settings,
      activities,
      leaves,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `天水圍婦聯_系統備份_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportBackup = (parsed) => {
    if (Array.isArray(parsed.activities)) {
      setActivities(parsed.activities);
      saveLocalActivities(parsed.activities);
    }
    if (Array.isArray(parsed.leaves)) {
      setLeaves(parsed.leaves);
      saveLocalLeaves(parsed.leaves);
    }
    if (parsed.settings) {
      const merged = { ...settings, ...parsed.settings };
      setSettings(merged);
      saveLocalSettings(merged);
    }
  };

  const handleResetSample = () => {
    setActivities(SAMPLE_ACTIVITIES);
    setLeaves(SAMPLE_LEAVES);
    saveLocalActivities(SAMPLE_ACTIVITIES);
    saveLocalLeaves(SAMPLE_LEAVES);
    setSelectedMonth('2026-10');
  };

  const handleImportExcel = async (file) => {
    try {
      const { reportMonth, activities: importedList, discoveredStaff } =
        await importMasterExcelFile(file);
      if (importedList.length === 0) {
        alert('此 Excel 檔案第 17 列起沒有找到活動記錄。');
        return;
      }

      let addedCount = 0;
      setActivities((prev) => {
        const existingKeys = new Set(
          prev.map((a) => `${a.completionMonth}|${a.staff}|${a.title}`)
        );
        const fresh = importedList.filter(
          (a) => !existingKeys.has(`${a.completionMonth}|${a.staff}|${a.title}`)
        );
        addedCount = fresh.length;
        const next = [...fresh, ...prev];
        saveLocalActivities(next);
        return next;
      });

      if (discoveredStaff.length > 0) {
        setSettings((prev) => {
          const mergedStaff = [...new Set([...prev.staffList, ...discoveredStaff])];
          const next = { ...prev, staffList: mergedStaff };
          saveLocalSettings(next);
          return next;
        });
      }

      setSelectedMonth(reportMonth);
      alert(
        `成功匯入 ${reportMonth} 報表！新增了 ${addedCount} 筆活動記錄（重複項目已自動略過）。`
      );
    } catch (err) {
      alert(`匯入 Excel 失敗：${err.message}`);
    }
  };

  return (
    <div className="min-h-screen pb-24 lg:pb-10 lg:pl-72">
      <DesktopSidebar
        settings={settings}
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        isUnlocked={isUnlocked}
        syncStatus={syncStatus}
        isSyncing={isSyncing}
        counts={{ activities: activities.length, leaves: leaves.length }}
        onRefresh={() => {
          if (settings.gasUrl) {
            syncFromCloud(settings);
          } else {
            const local = loadLocalData();
            setActivities(local.activities);
            setLeaves(local.leaves);
          }
        }}
        onOpenSettings={() => setShowSettings(true)}
        onAddActivity={() => {
          setModalDefaultDate('');
          setEditingActivity({});
        }}
        onAddLeave={() => {
          setModalDefaultDate('');
          setShowLeaveModal(true);
        }}
        onQuickExport={handleQuickExport}
        onLock={handleLock}
      />

      <div className="max-w-3xl lg:max-w-6xl mx-auto px-3 sm:px-4 lg:px-7 pt-3 sm:pt-5 lg:pt-6">
        <HeaderCard
          settings={settings}
          isUnlocked={isUnlocked}
          syncStatus={syncStatus}
          isSyncing={isSyncing}
          onRefresh={() => {
            if (settings.gasUrl) {
              syncFromCloud(settings);
            } else {
              const local = loadLocalData();
              setActivities(local.activities);
              setLeaves(local.leaves);
            }
          }}
          onOpenSettings={() => setShowSettings(true)}
          onAddActivity={() => {
            setModalDefaultDate('');
            setEditingActivity({});
          }}
          onAddLeave={() => {
            setModalDefaultDate('');
            setShowLeaveModal(true);
          }}
          onQuickExport={handleQuickExport}
          onLock={handleLock}
        />

        {!isUnlocked ? (
          <LockScreen onUnlock={handleUnlock} errorMessage={pinError} />
        ) : (
          <main>
            {activeTab === 'calendar' && (
              <CalendarView
                activities={activities}
                leaves={leaves}
                staffList={settings.staffList}
                settings={settings}
                selectedMonth={selectedMonth}
                onChangeMonth={setSelectedMonth}
                onSelectActivity={(act) => setEditingActivity(act)}
                onQuickAddActivity={(dateStr) => {
                  setModalDefaultDate(dateStr);
                  setEditingActivity({});
                }}
                onQuickAddLeave={(dateStr) => {
                  setModalDefaultDate(dateStr);
                  setShowLeaveModal(true);
                }}
              />
            )}

            {activeTab === 'activities' && (
              <ActivityListView
                activities={activities}
                staffList={settings.staffList}
                settings={settings}
                selectedMonth={selectedMonth}
                onChangeMonth={setSelectedMonth}
                onAdd={() => {
                  setModalDefaultDate('');
                  setEditingActivity({});
                }}
                onEdit={(act) => setEditingActivity(act)}
                onDuplicate={handleDuplicateActivity}
                onDelete={handleDeleteActivity}
                onToggleComplete={handleToggleComplete}
              />
            )}

            {activeTab === 'leaves' && (
              <LeaveView
                leaves={leaves}
                staffList={settings.staffList}
                onAddLeave={() => {
                  setModalDefaultDate('');
                  setShowLeaveModal(true);
                }}
                onDeleteLeave={handleDeleteLeave}
              />
            )}

            {activeTab === 'reports' && (
              <ReportsView
                activities={activities}
                selectedMonth={selectedMonth}
                onChangeMonth={setSelectedMonth}
                sheetTitle={settings.sheetTitle}
                settings={settings}
                onImportExcel={handleImportExcel}
              />
            )}
          </main>
        )}
      </div>

      <BottomNav
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        disabled={!isUnlocked}
      />

      {editingActivity !== null && (
        <ActivityModal
          initialData={editingActivity.id || editingActivity.title ? editingActivity : null}
          defaultDate={modalDefaultDate}
          staffList={settings.staffList}
          settings={settings}
          onAddCustomOption={handleAddCustomOption}
          onSave={handleSaveActivity}
          onClose={() => setEditingActivity(null)}
        />
      )}

      {showLeaveModal && (
        <LeaveModal
          staffList={settings.staffList}
          defaultDate={modalDefaultDate}
          onSave={handleSaveLeave}
          onClose={() => setShowLeaveModal(false)}
        />
      )}

      {showSettings && (
        <SettingsModal
          settings={settings}
          onSaveSettings={handleSaveSettings}
          onClose={() => setShowSettings(false)}
          onExportBackup={handleExportBackup}
          onImportBackup={handleImportBackup}
          onResetSample={handleResetSample}
        />
      )}
    </div>
  );
}
