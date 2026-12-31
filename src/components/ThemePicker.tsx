import React, { useState } from 'react';
import { Palette, ImagePlus, Trash2 } from 'lucide-react';
import { ThemeName, getTheme, setTheme } from '../utils/theme';
import { api, errorMessage } from '../utils/api';
import { compressImage } from '../utils/image';

const OPTIONS: { id: ThemeName; label: string; swatch: string }[] = [
  { id: 'dark', label: 'Dark', swatch: 'linear-gradient(90deg,#0b1024,#534AB7)' },
  { id: 'light', label: 'Light', swatch: 'linear-gradient(90deg,#ffffff,#e2e8f0)' },
  { id: 'gradient', label: 'Gradient (moving)', swatch: 'linear-gradient(90deg,#6d28d9,#db2777,#2563eb,#0891b2)' },
  { id: 'custom', label: 'My background', swatch: 'linear-gradient(90deg,#334155,#94a3b8)' },
];

// Tells the background layer that the background changed
const announce = () => window.dispatchEvent(new Event('fz-bg-changed'));

export const ThemePicker: React.FC = () => {
  const [current, setCurrent] = useState<ThemeName>(getTheme());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasBackground, setHasBackground] = useState<boolean | null>(null);

  React.useEffect(() => {
    api<{ user: { backgroundId: string | null } }>('GET', '/api/me')
      .then((d) => setHasBackground(Boolean(d.user.backgroundId)))
      .catch(() => setHasBackground(false));
  }, []);

  const choose = (t: ThemeName) => {
    setTheme(t);
    setCurrent(t);
    announce();
  };

  const upload = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setBusy(true);
    try {
      let image: string;
      if (file.type === 'image/jpeg' || file.type === 'image/png') {
        image = await compressImage(file, 1920, 0.85);
      } else {
        if (file.size > 4_000_000) throw new Error('The file is too large. Keep it under about 4 MB.');
        image = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = () => reject(new Error('Could not read the file.'));
          reader.readAsDataURL(file);
        });
      }
      await api('POST', '/api/me/background', { image });
      setHasBackground(true);
      choose('custom');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const removeBackground = async () => {
    setBusy(true);
    try {
      await api('POST', '/api/me/background/delete', {});
      setHasBackground(false);
      announce();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl p-4 shadow-xs border border-slate-200/70">
      <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5 mb-3">
        <Palette className="w-4 h-4 text-purple-600" /> Theme
      </h3>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {OPTIONS.map((o) => (
          <button
            key={o.id}
            type="button"
            onClick={() => choose(o.id)}
            className={`p-2.5 rounded-xl border text-left cursor-pointer ${
              current === o.id ? 'border-purple-500 ring-2 ring-purple-300' : 'border-slate-200'
            }`}
          >
            <span className="block h-6 rounded-lg mb-2" style={{ background: o.swatch }} />
            <span className="block text-xs font-semibold text-slate-900">{o.label}</span>
          </button>
        ))}
      </div>

      <div className="mt-4 p-3 rounded-xl bg-purple-50/50 border border-purple-100">
        <p className="text-xs font-bold text-slate-900 mb-1">Upload your own background</p>
        <p className="text-[11px] text-slate-600 mb-2">JPG, PNG, GIF, or MP4 video. Keep it under about 4 MB. It is saved to your account.</p>
        <div className="flex flex-wrap gap-2">
          <label className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-purple-600 to-indigo-600 cursor-pointer ${busy ? 'opacity-50 pointer-events-none' : ''}`}>
            <ImagePlus className="w-3.5 h-3.5" /> {busy ? 'Uploading…' : 'Choose file'}
            <input type="file" accept="image/jpeg,image/png,image/gif,image/webp,video/mp4" className="hidden" onChange={(e) => { upload(e.target.files?.[0]); e.target.value = ''; }} />
          </label>
          {hasBackground && (
            <button type="button" onClick={removeBackground} disabled={busy} className="flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-bold text-rose-600 bg-rose-50 cursor-pointer disabled:opacity-50">
              <Trash2 className="w-3.5 h-3.5" /> Remove
            </button>
          )}
        </div>
        {error && <p className="text-[11px] font-medium text-rose-600 mt-2">{error}</p>}
      </div>
    </div>
  );
};
