import React, { useEffect, useState } from 'react';
import { Music, Upload, Trash2 } from 'lucide-react';
import { api, errorMessage } from '../utils/api';

// Lets the user upload a song from the phone. It plays automatically when the profile opens.
export const SongUpload: React.FC = () => {
  const [hasSong, setHasSong] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<{ user: { songFileId: string | null } }>('GET', '/api/me')
      .then((d) => setHasSong(Boolean(d.user.songFileId)))
      .catch(() => setHasSong(false));
  }, []);

  const upload = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    if (file.size > 5_000_000) {
      setError('The song is too large. Keep it under about 5 MB.');
      return;
    }
    setBusy(true);
    try {
      const audio = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Could not read the file.'));
        reader.readAsDataURL(file);
      });
      await api('POST', '/api/me/song-file', { audio });
      setHasSong(true);
      window.dispatchEvent(new Event('fz-song-changed'));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      await api('POST', '/api/me/song-file/delete', {});
      setHasSong(false);
      window.dispatchEvent(new Event('fz-song-changed'));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl p-4 shadow-xs border border-slate-200/70 mb-4">
      <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
        <Music className="w-4 h-4 text-purple-600" /> My own song
      </h3>
      <p className="text-[11px] text-slate-500 mt-1">
        Upload an MP3, M4A, AAC, OGG, or WAV from your phone. It plays automatically when you open your profile. Keep it under about 5 MB.
      </p>
      <div className="flex flex-wrap items-center gap-2 mt-3">
        <label className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-purple-600 to-indigo-600 cursor-pointer ${busy ? 'opacity-50 pointer-events-none' : ''}`}>
          <Upload className="w-3.5 h-3.5" /> {busy ? 'Uploading…' : 'Upload song'}
          <input type="file" accept="audio/mpeg,audio/mp4,audio/x-m4a,audio/aac,audio/ogg,audio/wav,audio/x-wav,.mp3,.m4a,.aac,.ogg,.wav" className="hidden" onChange={(e) => { upload(e.target.files?.[0]); e.target.value = ''; }} />
        </label>
        {hasSong && (
          <button type="button" onClick={remove} disabled={busy} className="flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-bold text-rose-600 bg-rose-50 cursor-pointer disabled:opacity-50">
            <Trash2 className="w-3.5 h-3.5" /> Remove
          </button>
        )}
      </div>
      {hasSong === false && <p className="text-[11px] text-slate-500 mt-2">No song uploaded yet.</p>}
      {error && <p className="text-[11px] font-medium text-rose-600 mt-2">{error}</p>}
    </div>
  );
};
