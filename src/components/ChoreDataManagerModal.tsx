import React, { useState } from 'react';
import { Room, EffortLevel, RoomSettings } from '../types';
import { X, Upload, Download, Check, Sparkles, Sliders } from 'lucide-react';
import { playClickSound } from '../utils/audio';

interface ChoreDataManagerModalProps {
  room: Room;
  isOpen: boolean;
  onClose: () => void;
  onSaveChores: (chores: { chore: string; effort: EffortLevel }[]) => Promise<void>;
  onSaveSettings: (settings: Partial<RoomSettings>) => Promise<void>;
}

export const ChoreDataManagerModal: React.FC<ChoreDataManagerModalProps> = ({
  room,
  isOpen,
  onClose,
  onSaveChores,
  onSaveSettings,
}) => {
  const [chores, setChores] = useState<
    { number: number; chore: string; effort: EffortLevel }[]
  >(
    room.tiles.map((t) => ({
      number: t.number,
      chore: t.chore,
      effort: t.effort,
    }))
  );

  const [deadlineMinutes, setDeadlineMinutes] = useState<number>(
    room.settings.deadlineMinutes || 30
  );
  const [stealBonusPct, setStealBonusPct] = useState<number>(
    room.settings.stealBonusPct || 50
  );
  const [weeklyReward, setWeeklyReward] = useState<string>(
    room.settings.weeklyReward || 'Pick the Sunday movie'
  );

  const [activeTab, setActiveTab] = useState<'chores' | 'rules' | 'import'>('chores');
  const [importJsonText, setImportJsonText] = useState<string>('');
  const [importError, setImportError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState<boolean>(false);

  if (!isOpen) return null;

  const presets = [
    {
      name: 'Default House',
      items: [
        { chore: 'Wash the dishes', effort: 'high' as EffortLevel },
        { chore: 'Take out the bin', effort: 'low' as EffortLevel },
        { chore: 'Fold the laundry', effort: 'medium' as EffortLevel },
        { chore: 'Sweep the floor', effort: 'medium' as EffortLevel },
        { chore: 'Clear the table', effort: 'low' as EffortLevel },
        { chore: 'Make the bed', effort: 'low' as EffortLevel },
      ],
    },
    {
      name: 'Shared Flat / Roommates',
      items: [
        { chore: 'Wipe kitchen stovetop', effort: 'high' as EffortLevel },
        { chore: 'Empty recycling bin', effort: 'low' as EffortLevel },
        { chore: 'Clean bathroom sink & mirror', effort: 'medium' as EffortLevel },
        { chore: 'Vacuum common living room', effort: 'medium' as EffortLevel },
        { chore: 'Unload dishwasher', effort: 'low' as EffortLevel },
        { chore: 'Wipe dining table', effort: 'low' as EffortLevel },
      ],
    },
    {
      name: 'Family with Kids',
      items: [
        { chore: 'Organize toy chest', effort: 'medium' as EffortLevel },
        { chore: 'Pack school backpacks', effort: 'low' as EffortLevel },
        { chore: 'Feed pets & wash bowls', effort: 'low' as EffortLevel },
        { chore: 'Fold clothes & socks', effort: 'medium' as EffortLevel },
        { chore: 'Set dinner plates & cups', effort: 'low' as EffortLevel },
        { chore: 'Clean bedroom floor', effort: 'high' as EffortLevel },
      ],
    },
    {
      name: 'Fast Testing Mode (1 Min Deadline)',
      items: [
        { chore: 'Clear workspace desk', effort: 'low' as EffortLevel },
        { chore: 'Wash coffee mug', effort: 'low' as EffortLevel },
        { chore: 'Throw away scrap paper', effort: 'low' as EffortLevel },
        { chore: 'Straighten chair & blanket', effort: 'low' as EffortLevel },
        { chore: 'Wipe keyboard & mousepad', effort: 'medium' as EffortLevel },
        { chore: 'Empty small trash can', effort: 'medium' as EffortLevel },
      ],
    },
  ];

  const applyPreset = (preset: (typeof presets)[0]) => {
    playClickSound();
    setChores(
      preset.items.map((item, idx) => ({
        number: idx + 1,
        chore: item.chore,
        effort: item.effort,
      }))
    );
    if (preset.name.includes('Fast Testing')) {
      setDeadlineMinutes(1);
    }
  };

  const handleChoreChange = (index: number, field: 'chore' | 'effort', value: string) => {
    const updated = [...chores];
    if (field === 'chore') {
      updated[index].chore = value;
    } else {
      updated[index].effort = value as EffortLevel;
    }
    setChores(updated);
  };

  const handleExportJson = () => {
    const exportData = {
      chores: chores.map((c) => ({ chore: c.chore, effort: c.effort })),
      settings: { deadlineMinutes, stealBonusPct, weeklyReward },
    };
    const blob = new Blob([JSON.stringify(exportData, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dice_and_dominate_chores_${room.roomCode}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = () => {
    setImportError(null);
    try {
      const parsed = JSON.parse(importJsonText);
      if (Array.isArray(parsed.chores) && parsed.chores.length === 6) {
        setChores(
          parsed.chores.map((c: any, idx: number) => ({
            number: idx + 1,
            chore: c.chore || `Chore ${idx + 1}`,
            effort: c.effort || 'medium',
          }))
        );
        if (parsed.settings?.deadlineMinutes) {
          setDeadlineMinutes(Number(parsed.settings.deadlineMinutes));
        }
        if (parsed.settings?.weeklyReward) {
          setWeeklyReward(String(parsed.settings.weeklyReward));
        }
        setActiveTab('chores');
      } else {
        setImportError('JSON must include a "chores" array with exactly 6 chore items.');
      }
    } catch (e: any) {
      setImportError('Invalid JSON format: ' + e.message);
    }
  };

  const handleSaveAll = async () => {
    setIsSaving(true);
    try {
      await onSaveChores(chores.map((c) => ({ chore: c.chore, effort: c.effort })));
      await onSaveSettings({ deadlineMinutes, stealBonusPct, weeklyReward });
      onClose();
    } catch (err: any) {
      alert('Save failed: ' + err.message);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
      <div className="relative w-full max-w-xl rounded-3xl bg-slate-900 border border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between p-4 md:p-5 border-b border-slate-800 bg-slate-900 shrink-0">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs text-amber-400 font-bold uppercase">
                Original Data Setup
              </span>
            </div>
            <h2 className="text-lg font-bold text-slate-100">Chore Battle Dataset &amp; Rules</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Bar */}
        <div className="flex items-center gap-1 p-2 bg-slate-950 border-b border-slate-800 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('chores')}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'chores'
                ? 'bg-amber-500 text-slate-950 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            6 Chores (Tiles 1-6)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('rules')}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'rules'
                ? 'bg-amber-500 text-slate-950 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Deadlines &amp; Prizes
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('import')}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'import'
                ? 'bg-amber-500 text-slate-950 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Import / Export JSON
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 overflow-y-auto space-y-4 flex-1">
          {activeTab === 'chores' && (
            <>
              {/* Presets Strip */}
              <div>
                <span className="text-[11px] font-mono uppercase text-slate-400 font-bold block mb-2">
                  Quick Household Presets:
                </span>
                <div className="flex flex-wrap gap-2">
                  {presets.map((preset) => (
                    <button
                      key={preset.name}
                      type="button"
                      onClick={() => applyPreset(preset)}
                      className="py-1 px-2.5 rounded-lg text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium border border-slate-700/60 transition-colors cursor-pointer"
                    >
                      {preset.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* 6 Chore Inputs */}
              <div className="space-y-2.5 pt-2">
                <span className="text-[11px] font-mono uppercase text-slate-400 font-bold block">
                  Customize the 6 Die Face Chores:
                </span>
                {chores.map((c, idx) => (
                  <div
                    key={c.number}
                    className="flex items-center gap-2.5 p-2 rounded-xl bg-slate-950/60 border border-slate-800/80"
                  >
                    <div className="w-8 h-8 rounded-lg bg-slate-800 text-amber-400 font-mono font-bold flex items-center justify-center shrink-0 text-sm">
                      {c.number}
                    </div>

                    <input
                      type="text"
                      value={c.chore}
                      onChange={(e) => handleChoreChange(idx, 'chore', e.target.value)}
                      placeholder={`Chore for Die Face ${c.number}`}
                      className="flex-1 bg-transparent border-none text-slate-200 text-sm focus:outline-none focus:ring-0 placeholder:text-slate-600 font-medium"
                    />

                    <select
                      value={c.effort}
                      onChange={(e) => handleChoreChange(idx, 'effort', e.target.value)}
                      className="bg-slate-800 text-slate-300 text-xs font-mono font-semibold rounded-lg px-2.5 py-1.5 border border-slate-700 focus:outline-none cursor-pointer"
                    >
                      <option value="low">Low (+10)</option>
                      <option value="medium">Medium (+15)</option>
                      <option value="high">High (+20)</option>
                    </select>
                  </div>
                ))}
              </div>
            </>
          )}

          {activeTab === 'rules' && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-200 mb-1">
                  Chore Deadline Duration (Minutes)
                </label>
                <p className="text-xs text-slate-400 mb-2">
                  When a player rolls a chore, they must submit proof before this deadline passes, or it becomes stealable by other housemates.
                </p>
                <div className="flex items-center gap-3">
                  <input
                    type="number"
                    min="1"
                    max="180"
                    value={deadlineMinutes}
                    onChange={(e) => setDeadlineMinutes(Number(e.target.value) || 1)}
                    className="w-24 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-100 font-mono text-sm focus:outline-none focus:border-amber-500"
                  />
                  <div className="flex gap-1.5 text-xs">
                    <button
                      type="button"
                      onClick={() => setDeadlineMinutes(1)}
                      className={`px-2.5 py-1.5 rounded-lg border font-mono ${
                        deadlineMinutes === 1
                          ? 'bg-amber-500/20 border-amber-500 text-amber-300'
                          : 'bg-slate-800 border-slate-700 text-slate-400'
                      }`}
                    >
                      1 min (Demo test)
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeadlineMinutes(15)}
                      className={`px-2.5 py-1.5 rounded-lg border font-mono ${
                        deadlineMinutes === 15
                          ? 'bg-amber-500/20 border-amber-500 text-amber-300'
                          : 'bg-slate-800 border-slate-700 text-slate-400'
                      }`}
                    >
                      15 min
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeadlineMinutes(30)}
                      className={`px-2.5 py-1.5 rounded-lg border font-mono ${
                        deadlineMinutes === 30
                          ? 'bg-amber-500/20 border-amber-500 text-amber-300'
                          : 'bg-slate-800 border-slate-700 text-slate-400'
                      }`}
                    >
                      30 min (Default)
                    </button>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-200 mb-1">
                  Steal Bonus Percentage
                </label>
                <p className="text-xs text-slate-400 mb-2">
                  Bonus points awarded to a player who steals an expired chore and completes it.
                </p>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={stealBonusPct}
                  onChange={(e) => setStealBonusPct(Number(e.target.value) || 0)}
                  className="w-24 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-100 font-mono text-sm focus:outline-none focus:border-amber-500"
                />
                <span className="ml-2 font-mono text-xs text-slate-400">%</span>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-200 mb-1">
                  Weekly Household Prize / Reward
                </label>
                <p className="text-xs text-slate-400 mb-2">
                  What the Sunday / weekly territory winner gets (e.g., skips chore duty, picks movie).
                </p>
                <input
                  type="text"
                  value={weeklyReward}
                  onChange={(e) => setWeeklyReward(e.target.value)}
                  placeholder="e.g. Pick Sunday movie, Cook picks dinner"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-100 text-sm focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>
          )}

          {activeTab === 'import' && (
            <div className="space-y-3">
              <p className="text-xs text-slate-300">
                You can import or export original chore datasets in clean JSON format for your home.
              </p>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleExportJson}
                  className="py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Export JSON</span>
                </button>
              </div>

              <div>
                <label className="block text-xs font-mono text-slate-400 mb-1">
                  Paste Custom JSON:
                </label>
                <textarea
                  rows={7}
                  value={importJsonText}
                  onChange={(e) => setImportJsonText(e.target.value)}
                  placeholder={`{\n  "chores": [\n    { "chore": "Clean oven", "effort": "high" },\n    { "chore": "Take out trash", "effort": "low" },\n    ...\n  ]\n}`}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-200 font-mono text-xs focus:outline-none focus:border-amber-500"
                />
              </div>

              {importError && (
                <p className="text-xs font-mono text-rose-400">{importError}</p>
              )}

              <button
                type="button"
                onClick={handleImportJson}
                disabled={!importJsonText.trim()}
                className="py-2 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-200 text-xs font-semibold transition-colors cursor-pointer"
              >
                Apply Imported JSON
              </button>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-900 flex items-center justify-end gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="py-2.5 px-4 rounded-xl text-slate-400 hover:text-slate-200 text-xs font-semibold cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSaveAll}
            disabled={isSaving}
            className="py-2.5 px-5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-slate-950 text-xs font-extrabold shadow-md flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            {isSaving ? (
              <span>Saving...</span>
            ) : (
              <>
                <Check className="w-4 h-4" />
                <span>Save Household Setup</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
