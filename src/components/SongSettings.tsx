import React, { useEffect, useState } from 'react';
import { Music, Save } from 'lucide-react';
import { api, errorMessage } from '../utils/api';
import { parseSongUrl } from '../utils/songEmbed';
import { SongUpload } from './SongUpload';

// The profile song lives in Settings: paste a Spotify or YouTube link, or upload your own file.
export const SongSettings: React.FC = () => {
  const [link, setLink] = useState('');
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<{ user: { profileSong?: string | null } }>('GET', '/api/me')
      .then((d) => setLink(d.user.profileSong ?? ''))
      .catch(() => undefined);
  }, []);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const raw = link.trim();
    setError(null);
    if (raw && !parseSongUrl(raw)) {
      setError('Use a Spotify or YouTube link.');
      return;
    }
    setBusy(true);
    try {
      await api('PATCH', '/api/me', { profileSong: raw });
      window.dispatchEvent(new Event('fz-song-changed'));
      setSaved(true);
      window.setTimeout(() => setSaved(false), 2000);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl p-4 shadow-xs border border-slate-200/70 space-y-4">
      <div>
        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
          <Music className="w-4 h-4 text-purple-600" /> Profile song
        </h3>
        <p className="text-[11px] text-slate-500 mt-1">Paste a Spotify or YouTube link, or upload your own song below. It plays at the bottom of the screen.</p>
        <form onSubmit={save} className="mt-3 flex gap-2">
          <input
            type="text"
            value={link}
            onChange={(e) => setLink(e.target.value)}
            placeholder="https://open.spotify.com/… or https://youtu.be/…"
            className="flex-1 min-w-0 text-xs p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-purple-500"
          />
          <button type="submit" disabled={busy} aria-label="Save song link" className="px-3 rounded-xl text-white bg-gradient-to-r from-purple-600 to-indigo-600 cursor-pointer disabled:opacity-50">
            <Save className="w-3.5 h-3.5" />
          </button>
        </form>
        {saved && <p className="text-[11px] text-emerald-700 mt-1">Saved.</p>}
        {error && <p className="text-[11px] text-rose-600 mt-1">{error}</p>}
      </div>
      <SongUpload />
    </div>
  );
};
