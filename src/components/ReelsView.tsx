import React, { useEffect, useState } from 'react';
import { Video, Heart, MessageCircle, Eye, Plus, X, Trash2, Send } from 'lucide-react';
import { UserProfile } from '../types';
import { api, errorMessage } from '../utils/api';

interface Comment { id: string; name: string; text: string; createdAt: string }
interface Reel {
  id: string;
  caption: string;
  videoId: string;
  author: { id: string; name: string; avatar: string } | null;
  mine: boolean;
  likes: number;
  liked: boolean;
  comments: Comment[];
  views: number;
  createdAt: string;
}

// One reel: loads its video when shown, counts a view when played, and has like and comment
const ReelCard: React.FC<{ reel: Reel; onChanged: (r: Reel) => void; onDeleted: () => void }> = ({ reel, onChanged, onDeleted }) => {
  const [src, setSrc] = useState<string | null>(null);
  const [showComments, setShowComments] = useState(false);
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [counted, setCounted] = useState(false);

  useEffect(() => {
    api<{ image: string }>('GET', `/api/photos/${reel.videoId}`)
      .then((d) => setSrc(d.image))
      .catch((err) => setError(errorMessage(err)));
  }, [reel.videoId]);

  const like = async () => {
    try {
      const d = await api<{ reel: Reel }>('POST', '/api/reels/like', { reelId: reel.id });
      onChanged(d.reel);
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const comment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    try {
      const d = await api<{ reel: Reel }>('POST', '/api/reels/comment', { reelId: reel.id, text: text.trim() });
      setText('');
      onChanged(d.reel);
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const onPlay = async () => {
    if (counted) return;
    setCounted(true);
    try {
      const d = await api<{ views: number }>('POST', '/api/reels/view', { reelId: reel.id });
      onChanged({ ...reel, views: d.views });
    } catch {
      // counting a view is optional
    }
  };

  const remove = async () => {
    try {
      await api('POST', '/api/reels/delete', { reelId: reel.id });
      onDeleted();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  return (
    <div className="bg-white rounded-3xl overflow-hidden border border-slate-200 shadow-xs">
      <div className="flex items-center gap-2.5 p-3">
        {reel.author && <img src={reel.author.avatar} alt="" className="w-9 h-9 rounded-full object-cover" />}
        <div className="min-w-0">
          <p className="text-sm font-bold text-slate-900 truncate">{reel.author?.name ?? 'Member'}</p>
          <p className="text-[11px] text-slate-500">{new Date(reel.createdAt).toLocaleDateString()}</p>
        </div>
        {reel.mine && (
          <button type="button" onClick={remove} aria-label="Delete reel" className="ml-auto p-2 text-rose-600 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
        )}
      </div>

      <div className="bg-black aspect-[9/16] max-h-[520px] w-full flex items-center justify-center">
        {src ? (
          <video src={src} controls playsInline loop onPlay={onPlay} className="w-full h-full object-contain" />
        ) : (
          <p className="text-xs text-slate-400">{error ?? 'Loading video…'}</p>
        )}
      </div>

      {reel.caption && <p className="px-3 pt-3 text-sm text-slate-800">{reel.caption}</p>}

      <div className="flex items-center gap-4 px-3 py-2.5 text-xs text-slate-600">
        <button type="button" onClick={like} className={`flex items-center gap-1 cursor-pointer ${reel.liked ? 'text-rose-600 font-bold' : ''}`}>
          <Heart className={`w-4 h-4 ${reel.liked ? 'fill-rose-600' : ''}`} /> {reel.likes}
        </button>
        <button type="button" onClick={() => setShowComments((v) => !v)} className="flex items-center gap-1 cursor-pointer">
          <MessageCircle className="w-4 h-4" /> {reel.comments.length}
        </button>
        <span className="flex items-center gap-1 ml-auto"><Eye className="w-4 h-4" /> {reel.views}</span>
      </div>

      {showComments && (
        <div className="px-3 pb-3 space-y-2">
          {reel.comments.map((c) => (
            <p key={c.id} className="text-xs text-slate-700"><span className="font-bold">{c.name}</span> {c.text}</p>
          ))}
          <form onSubmit={comment} className="flex gap-2">
            <input type="text" value={text} onChange={(e) => setText(e.target.value)} maxLength={300} placeholder="Write a comment" className="flex-1 text-xs p-2 rounded-xl border border-slate-200 focus:outline-none focus:border-purple-500" />
            <button type="submit" aria-label="Send comment" className="p-2 rounded-xl text-white bg-gradient-to-r from-purple-600 to-indigo-600 cursor-pointer"><Send className="w-3.5 h-3.5" /></button>
          </form>
        </div>
      )}

      {error && <p className="px-3 pb-3 text-[11px] text-rose-600">{error}</p>}
    </div>
  );
};

export const ReelsView: React.FC<{ user: UserProfile }> = () => {
  const [reels, setReels] = useState<Reel[]>([]);
  const [adding, setAdding] = useState(false);
  const [caption, setCaption] = useState('');
  const [file, setFile] = useState<{ name: string; data: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = () =>
    api<{ reels: Reel[] }>('GET', '/api/reels')
      .then((d) => setReels(d.reels))
      .catch((err) => setError(errorMessage(err)));

  useEffect(() => {
    load();
  }, []);

  const pick = (f: File | undefined) => {
    if (!f) return;
    setError(null);
    if (f.size > 5_000_000) {
      setError('The video is too large. Keep it under about 5 MB, or use a short clip.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setFile({ name: f.name, data: String(reader.result) });
    reader.onerror = () => setError('Could not read the video.');
    reader.readAsDataURL(f);
  };

  const publish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setError('Choose a video first.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await api('POST', '/api/reels', { caption: caption.trim(), video: file.data });
      setCaption('');
      setFile(null);
      setAdding(false);
      load();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const replace = (r: Reel) => setReels((prev) => prev.map((x) => (x.id === r.id ? { ...x, ...r } : x)));

  return (
    <div className="space-y-4 mb-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2"><Video className="w-5 h-5 text-pink-600" /> Reels</h2>
        <button type="button" onClick={() => setAdding((v) => !v)} className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-pink-500 to-red-500 cursor-pointer">
          {adding ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />} {adding ? 'Close' : 'Upload reel'}
        </button>
      </div>

      {adding && (
        <form onSubmit={publish} className="bg-white rounded-2xl p-4 border border-pink-200 space-y-2">
          <label className="block text-xs p-3 rounded-xl border border-dashed border-slate-300 text-center cursor-pointer text-slate-600">
            {file ? file.name : 'Choose an MP4 or WebM video (under about 5 MB)'}
            <input type="file" accept="video/mp4,video/webm" className="hidden" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ''; }} />
          </label>
          <input type="text" value={caption} onChange={(e) => setCaption(e.target.value)} maxLength={300} placeholder="Caption" className="w-full text-sm p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-pink-500" />
          <button type="submit" disabled={busy} className="w-full py-2.5 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-pink-500 to-red-500 disabled:opacity-50 cursor-pointer">
            {busy ? 'Uploading…' : 'Post reel'}
          </button>
        </form>
      )}

      {error && <p className="text-xs font-medium text-rose-600">{error}</p>}

      {reels.length === 0 ? (
        <p className="text-xs text-slate-500 text-center py-12 bg-white rounded-2xl">No reels yet. Upload the first short video.</p>
      ) : (
        <div className="space-y-5 max-w-md mx-auto">
          {reels.map((r) => (
            <ReelCard key={r.id} reel={r} onChanged={replace} onDeleted={load} />
          ))}
        </div>
      )}
    </div>
  );
};
