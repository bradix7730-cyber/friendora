import React, { useEffect, useState } from 'react';
import { ImagePlus, Download, Trash2, Sparkles } from 'lucide-react';
import { api, errorMessage } from '../utils/api';

// Picture from text. Each person adds their own free Cloudflare token, so their own daily allowance is used.
export const ImageCard: React.FC = () => {
  const [saved, setSaved] = useState<boolean | null>(null);
  const [accountId, setAccountId] = useState('');
  const [token, setToken] = useState('');
  const [prompt, setPrompt] = useState('');
  const [image, setImage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = () =>
    api<{ user: { imageKeySaved: boolean } }>('GET', '/api/me')
      .then((d) => setSaved(d.user.imageKeySaved))
      .catch(() => setSaved(false));

  useEffect(() => {
    load();
  }, []);

  const saveKey = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api('POST', '/api/me/image-key', { accountId: accountId.trim(), token: token.trim() });
      setAccountId('');
      setToken('');
      load();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const removeKey = async () => {
    setBusy(true);
    try {
      await api('POST', '/api/me/image-key/delete', {});
      setImage(null);
      load();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const generate = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setImage(null);
    try {
      const d = await api<{ image: string; remaining: number }>('POST', '/api/ai/image', { prompt: prompt.trim() });
      setImage(d.image);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl p-4 shadow-xs border border-slate-200/70 mb-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
          <ImagePlus className="w-4 h-4 text-purple-600" /> Picture maker
        </h3>
        <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${saved ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
          {saved === null ? '…' : saved ? 'Ready' : 'Not set'}
        </span>
      </div>

      {saved === false && (
        <form onSubmit={saveKey} className="mt-3 space-y-2">
          <ol className="text-[11px] text-slate-600 list-decimal pl-4 space-y-1">
            <li>Open dash.cloudflare.com and sign up with your Gmail. It is free.</li>
            <li>Copy the <span className="font-semibold">Account ID</span> shown on the home page.</li>
            <li>Go to My Profile &gt; API Tokens &gt; Create Token. Choose the <span className="font-semibold">Workers AI</span> template, then Create Token.</li>
            <li>Copy the token and paste it below.</li>
          </ol>
          <input type="text" value={accountId} onChange={(e) => setAccountId(e.target.value)} required placeholder="Account ID" className="w-full text-xs p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-purple-500" />
          <input type="password" value={token} onChange={(e) => setToken(e.target.value)} required autoComplete="off" placeholder="API token" className="w-full text-xs p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-purple-500" />
          {error && <p className="text-[11px] font-medium text-rose-600">{error}</p>}
          <button type="submit" disabled={busy} className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-purple-600 to-indigo-600 disabled:opacity-40 cursor-pointer">
            {busy ? 'Checking…' : 'Save'}
          </button>
        </form>
      )}

      {saved && (
        <div className="mt-3 space-y-3">
          <form onSubmit={generate} className="space-y-2">
            <input type="text" value={prompt} onChange={(e) => setPrompt(e.target.value)} maxLength={500} required minLength={3} placeholder="Describe the picture, e.g. a diagram of the water cycle" className="w-full text-xs p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-purple-500" />
            <button type="submit" disabled={busy || prompt.trim().length < 3} className="w-full flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-purple-600 to-indigo-600 disabled:opacity-40 cursor-pointer">
              <Sparkles className="w-3.5 h-3.5" /> {busy ? 'Making your picture…' : 'Make picture'}
            </button>
          </form>
          {error && <p className="text-[11px] font-medium text-rose-600">{error}</p>}
          {image && (
            <div className="space-y-2">
              <img src={image} alt="Picture you made" className="w-full rounded-xl border border-slate-200" />
              <a href={image} download="friendora-picture.png" className="flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold text-purple-700 bg-purple-50 border border-purple-100">
                <Download className="w-3.5 h-3.5" /> Download
              </a>
            </div>
          )}
          <button type="button" onClick={removeKey} disabled={busy} className="flex items-center gap-1 text-[11px] font-semibold text-rose-600 cursor-pointer disabled:opacity-50">
            <Trash2 className="w-3 h-3" /> Remove my picture key
          </button>
        </div>
      )}
    </div>
  );
};
