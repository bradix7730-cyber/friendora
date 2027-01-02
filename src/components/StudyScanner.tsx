import React, { useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import { X, ImagePlus, UserPlus, MessageSquare, Camera } from 'lucide-react';
import { api, errorMessage } from '../utils/api';
import { ThreadRef } from './NotificationCenter';

interface Person { id: string; name: string; handle: string; avatar: string; relation: string }

// Reads a StudyHub QR code with the camera, or from a picture if the camera is not available
export const StudyScanner: React.FC<{ onClose: () => void; onOpenChat: (t: ThreadRef) => void }> = ({ onClose, onOpenChat }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState('Point the camera at a StudyHub QR code.');
  const [error, setError] = useState<string | null>(null);
  const [person, setPerson] = useState<Person | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  // Turns a decoded text like "studyhub:@maria" into a handle, then finds that person
  const handleText = async (text: string) => {
    const handle = text.trim().replace(/^studyhub:/i, '').trim();
    if (!handle.startsWith('@')) {
      setError('That code is not a StudyHub code.');
      return false;
    }
    try {
      const d = await api<{ people: Person[] }>('GET', `/api/users?q=${encodeURIComponent(handle)}`);
      const match = d.people.find((p) => p.handle.toLowerCase() === handle.toLowerCase());
      if (!match) {
        setError('No StudyHub user has that code.');
        return false;
      }
      setPerson(match);
      return true;
    } catch (err) {
      setError(errorMessage(err));
      return false;
    }
  };

  // Camera loop: keeps looking until it finds a code
  useEffect(() => {
    let stream: MediaStream | null = null;
    let timer: number | null = null;
    let done = false;

    const start = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
        if (!videoRef.current) return;
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        timer = window.setInterval(async () => {
          const v = videoRef.current;
          const c = canvasRef.current;
          if (done || !v || !c || v.videoWidth === 0) return;
          c.width = v.videoWidth;
          c.height = v.videoHeight;
          const ctx = c.getContext('2d');
          if (!ctx) return;
          ctx.drawImage(v, 0, 0, c.width, c.height);
          const img = ctx.getImageData(0, 0, c.width, c.height);
          const code = jsQR(img.data, img.width, img.height);
          if (code && code.data) {
            done = true;
            setStatus('Code found.');
            const ok = await handleText(code.data);
            if (!ok) {
              done = false;
              setStatus('Point the camera at a StudyHub QR code.');
            }
          }
        }, 300);
      } catch {
        setError('The camera is not available. Choose a picture of the QR code instead.');
      }
    };

    start();
    return () => {
      done = true;
      if (timer) window.clearInterval(timer);
      stream?.getTracks().forEach((t) => t.stop());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Fallback: read a QR code from a picture
  const fromPicture = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = async () => {
      const c = canvasRef.current;
      if (!c) return;
      c.width = img.width;
      c.height = img.height;
      const ctx = c.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(img, 0, 0);
      const data = ctx.getImageData(0, 0, c.width, c.height);
      const code = jsQR(data.data, data.width, data.height);
      URL.revokeObjectURL(url);
      if (!code || !code.data) {
        setError('No QR code found in that picture. Try a clearer one.');
        return;
      }
      await handleText(code.data);
    };
    img.onerror = () => setError('Could not open that picture.');
    img.src = url;
  };

  const addFriend = async () => {
    if (!person) return;
    setBusy(true);
    try {
      await api('POST', '/api/friends/request', { userId: person.id });
      setNotice(`Friend request sent to ${person.name}.`);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950 flex flex-col">
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
        <h2 className="text-base font-extrabold text-white">Scan QR code</h2>
        <button type="button" onClick={onClose} aria-label="Close scanner" className="text-slate-300 cursor-pointer"><X className="w-5 h-5" /></button>
      </div>

      {!person ? (
        <div className="flex-1 flex flex-col items-center p-4 gap-4">
          <div className="relative w-full max-w-sm aspect-square rounded-3xl overflow-hidden bg-black border border-violet-500/40">
            <video ref={videoRef} playsInline muted className="w-full h-full object-cover" />
            <div className="absolute inset-8 border-2 border-violet-400 rounded-2xl pointer-events-none" />
          </div>
          <p className="text-xs text-slate-300 text-center">{error ?? status}</p>
          <label className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold text-violet-200 bg-violet-500/20 cursor-pointer">
            <ImagePlus className="w-4 h-4" /> Choose a picture of the code
            <input type="file" accept="image/*" className="hidden" onChange={(e) => { fromPicture(e.target.files?.[0]); e.target.value = ''; }} />
          </label>
        </div>
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center p-6 gap-4">
          <img src={person.avatar} alt="" className="w-24 h-24 rounded-full object-cover" />
          <p className="text-lg font-extrabold text-white">{person.name}</p>
          <p className="text-xs text-violet-300">{person.handle}</p>
          {notice && <p className="text-xs text-emerald-400">{notice}</p>}
          {error && <p className="text-xs text-rose-400">{error}</p>}
          {person.relation === 'friends' ? (
            <button type="button" onClick={() => { onOpenChat({ kind: 'friend', id: person.id, name: person.name }); onClose(); }} className="w-full max-w-xs flex items-center justify-center gap-2 py-3 rounded-2xl text-sm font-bold text-white bg-gradient-to-r from-indigo-500 to-violet-600 cursor-pointer">
              <MessageSquare className="w-4 h-4" /> Message
            </button>
          ) : (
            <button type="button" onClick={addFriend} disabled={busy} className="w-full max-w-xs flex items-center justify-center gap-2 py-3 rounded-2xl text-sm font-bold text-white bg-gradient-to-r from-indigo-500 to-violet-600 disabled:opacity-50 cursor-pointer">
              <UserPlus className="w-4 h-4" /> {busy ? 'Sending…' : 'Add friend'}
            </button>
          )}
          <button type="button" onClick={() => { setPerson(null); setError(null); setNotice(null); }} className="text-xs text-slate-400 cursor-pointer flex items-center gap-1">
            <Camera className="w-3.5 h-3.5" /> Scan another code
          </button>
        </div>
      )}

      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
};
