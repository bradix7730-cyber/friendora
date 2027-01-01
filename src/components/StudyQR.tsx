import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Share2, Copy, X } from 'lucide-react';
import { api, errorMessage } from '../utils/api';

// StudyHub Chat's own QR code, in its own violet style. Others can scan it, or type the handle, to add you.
export const StudyQR: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [name, setName] = useState('');
  const [handle, setHandle] = useState('');
  const [image, setImage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    api<{ user: { name: string; handle: string } }>('GET', '/api/me')
      .then(async (d) => {
        setName(d.user.name);
        setHandle(d.user.handle);
        const url = await QRCode.toDataURL(`studyhub:${d.user.handle}`, {
          width: 260,
          margin: 2,
          color: { dark: '#4c1d95', light: '#ffffff' },
        });
        setImage(url);
      })
      .catch((err) => setError(errorMessage(err)));
  }, []);

  const share = async () => {
    const text = `Add me on StudyHub Chat: ${handle}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: 'StudyHub Chat', text });
        return;
      } catch {
        // cancelled or not allowed, copy instead
      }
    }
    await navigator.clipboard?.writeText(handle);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950 overflow-y-auto">
      <div className="max-w-md mx-auto p-5 space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-white">My QR code</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="text-slate-300 cursor-pointer"><X className="w-5 h-5" /></button>
        </div>

        <div className="bg-white rounded-3xl p-6 flex flex-col items-center shadow-xl">
          <p className="text-base font-extrabold text-slate-900">{name}</p>
          <p className="text-xs text-violet-700 font-semibold">{handle}</p>
          {image ? (
            <img src={image} alt="Your StudyHub QR code" className="w-64 h-64 mt-4" />
          ) : (
            <div className="w-64 h-64 mt-4 rounded-2xl bg-slate-100 flex items-center justify-center text-xs text-slate-500">{error ?? 'Making your code…'}</div>
          )}
          <p className="text-[11px] text-slate-500 text-center mt-4">Let a classmate scan this code, or type your handle, to add you as a friend.</p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button type="button" onClick={share} className="flex items-center justify-center gap-2 py-3 rounded-2xl text-sm font-bold text-white bg-gradient-to-r from-indigo-500 to-violet-600 cursor-pointer">
            <Share2 className="w-4 h-4" /> Share
          </button>
          <button type="button" onClick={() => { navigator.clipboard?.writeText(handle); setCopied(true); window.setTimeout(() => setCopied(false), 2000); }} className="flex items-center justify-center gap-2 py-3 rounded-2xl text-sm font-bold text-slate-200 bg-white/10 cursor-pointer">
            <Copy className="w-4 h-4" /> {copied ? 'Copied' : 'Copy handle'}
          </button>
        </div>
      </div>
    </div>
  );
};
