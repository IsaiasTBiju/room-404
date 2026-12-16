import { useRef, useState } from 'react';
import { Download, Trash2, Upload } from 'lucide-react';
import { Dialog } from '@/components/ui/Dialog';
import { useGame } from '@/stores/gameStore';
import { useSettings } from '@/stores/settings';
import { exportSaveText } from '@/stores/save';

export function downloadText(filename: string, text: string, type = 'application/json') {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function SettingsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const settings = useSettings();
  const save = useGame((s) => s.save);
  const importProgress = useGame((s) => s.importProgress);
  const resetProgress = useGame((s) => s.resetProgress);
  const setNickname = useGame((s) => s.setNickname);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    const text = await file.text();
    const res = importProgress(text);
    setMsg(
      res.ok
        ? { ok: true, text: 'Progress imported. It is marked as self-reported.' }
        : { ok: false, text: res.error },
    );
  };

  return (
    <Dialog open={open} onClose={onClose} title="Settings">
      <div className="stack">
        {save && (
          <div>
            <label htmlFor="nick">Nickname or team name</label>
            <input
              id="nick"
              type="text"
              defaultValue={save.nickname}
              maxLength={24}
              onBlur={(e) => setNickname(e.target.value)}
            />
          </div>
        )}
        <div className="row">
          <button
            className="btn"
            aria-pressed={settings.sound}
            onClick={() => settings.set({ sound: !settings.sound })}
          >
            Sound effects: {settings.sound ? 'on' : 'off'}
          </button>
          <button
            className="btn"
            aria-pressed={settings.largeText}
            onClick={() => settings.set({ largeText: !settings.largeText })}
          >
            Large text: {settings.largeText ? 'on' : 'off'}
          </button>
        </div>
        <div>
          <label htmlFor="motion">Animation</label>
          <select
            id="motion"
            value={settings.motion}
            onChange={(e) => settings.set({ motion: e.target.value as 'system' | 'reduce' | 'full' })}
          >
            <option value="system">Follow my device setting</option>
            <option value="reduce">Reduce motion</option>
            <option value="full">Full animation</option>
          </select>
        </div>
        <hr style={{ borderColor: 'var(--line)', width: '100%' }} />
        <div className="panel-title">Your progress</div>
        <p className="small muted">
          Progress is saved in this browser only. There are no accounts. Exported files and scores are
          self-reported and can be edited, so treat them as a friendly record rather than proof.
        </p>
        <div className="row">
          <button
            className="btn"
            disabled={!save}
            onClick={() =>
              save && downloadText(`room404-progress-${save.nickname}.json`, exportSaveText(save))
            }
          >
            <Download size={16} /> Export progress
          </button>
          <button className="btn" onClick={() => fileRef.current?.click()}>
            <Upload size={16} /> Import progress
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(e) => onFile(e.target.files?.[0])}
          />
        </div>
        {msg && <div className={`notice ${msg.ok ? 'notice--ok' : 'notice--bad'}`}>{msg.text}</div>}
        {save && (
          <div className="stack">
            {!confirmReset ? (
              <button className="btn btn--danger" onClick={() => setConfirmReset(true)}>
                <Trash2 size={16} /> Reset all progress…
              </button>
            ) : (
              <div className="notice notice--warn stack">
                <strong>Delete this save?</strong>
                <span>
                  This removes your score and completed challenges from this browser. Export first if you want
                  a copy.
                </span>
                <div className="row">
                  <button
                    className="btn btn--danger"
                    onClick={() => {
                      resetProgress();
                      setConfirmReset(false);
                      onClose();
                    }}
                  >
                    Yes, reset everything
                  </button>
                  <button className="btn" onClick={() => setConfirmReset(false)}>
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </Dialog>
  );
}
