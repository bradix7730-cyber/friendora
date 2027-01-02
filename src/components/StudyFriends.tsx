import React, { useEffect, useState } from 'react';
import { UserPlus, Check, X, MessageSquare, QrCode, Search, ScanLine } from 'lucide-react';
import { api, errorMessage } from '../utils/api';
import { ThreadRef } from './NotificationCenter';

interface Friend { id: string; name: string; handle: string; avatar: string }
interface Person { id: string; name: string; handle: string; avatar: string; relation: string }
interface Request { id: string; from: { id: string; name: string; avatar: string } | null }

// Friends tab: your friends, requests, and adding someone by handle
export const StudyFriends: React.FC<{ onOpenChat: (t: ThreadRef) => void; onShowQR: () => void; onScan?: () => void }> = ({ onOpenChat, onShowQR, onScan }) => {
  const [friends, setFriends] = useState<Friend[]>([]);
  const [requests, setRequests] = useState<Request[]>([]);
  const [query, setQuery] = useState('');
  const [found, setFound] = useState<Person[]>([]);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    api<{ friends: Friend[] }>('GET', '/api/friends').then((d) => setFriends(d.friends ?? [])).catch((err) => setError(errorMessage(err)));
    api<{ items: { type: string; id: string; from: Request['from'] }[] }>('GET', '/api/notifications')
      .then((d) => setRequests(d.items.filter((i) => i.type === 'request').map((i) => ({ id: i.id, from: i.from }))))
      .catch(() => undefined);
  };

  useEffect(load, []);

  // Search by name or handle, as you type
  useEffect(() => {
    const q = query.trim().replace(/^studyhub:/i, '');
    if (q.length < 2) {
      setFound([]);
      return;
    }
    const t = window.setTimeout(() => {
      api<{ people: Person[] }>('GET', `/api/users?q=${encodeURIComponent(q)}`).then((d) => setFound(d.people)).catch(() => undefined);
    }, 300);
    return () => window.clearTimeout(t);
  }, [query]);

  const respond = async (userId: string, accept: boolean) => {
    try {
      await api('POST', '/api/friends/respond', { userId, accept });
      load();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const addFriend = async (p: Person) => {
    try {
      await api('POST', '/api/friends/request', { userId: p.id });
      setQuery('');
      setFound([]);
      load();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-extrabold text-white">Friends</h2>
        <div className="flex gap-2">
          {onScan && (
            <button type="button" onClick={onScan} className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-violet-200 bg-violet-500/20 cursor-pointer">
              <ScanLine className="w-4 h-4" /> Scan
            </button>
          )}
          <button type="button" onClick={onShowQR} className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-violet-200 bg-violet-500/20 cursor-pointer">
            <QrCode className="w-4 h-4" /> My QR
          </button>
        </div>
      </div>

      <div className="relative">
        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Add by name or handle, e.g. @maria"
          className="w-full text-xs pl-8 pr-3 py-2.5 rounded-full bg-white/5 border border-white/10 text-white placeholder:text-slate-500 focus:outline-none focus:border-violet-500"
        />
      </div>

      {found.length > 0 && (
        <div className="rounded-2xl border border-white/10 divide-y divide-white/10 bg-white/5">
          {found.map((p) => (
            <div key={p.id} className="flex items-center justify-between gap-2 px-3 py-2.5">
              <div className="flex items-center gap-2 min-w-0">
                <img src={p.avatar} alt="" className="w-8 h-8 rounded-full object-cover" />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-white truncate">{p.name}</p>
                  <p className="text-[10px] text-slate-400 truncate">{p.handle}</p>
                </div>
              </div>
              {p.relation === 'friends' ? (
                <span className="text-[10px] text-emerald-400">Friend</span>
              ) : (
                <button type="button" onClick={() => addFriend(p)} className="flex items-center gap-1 text-[11px] font-bold text-white px-2.5 py-1.5 rounded-lg bg-violet-600 cursor-pointer">
                  <UserPlus className="w-3 h-3" /> Add
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {requests.length > 0 && (
        <div>
          <p className="text-xs font-bold text-slate-300 mb-2">Friend requests</p>
          <div className="space-y-2">
            {requests.map((r) => (
              <div key={r.id} className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-2xl bg-white/5">
                <p className="text-xs text-white truncate">{r.from?.name ?? 'Someone'} wants to be your friend</p>
                <div className="flex gap-1.5 shrink-0">
                  <button type="button" onClick={() => respond(r.id, true)} aria-label="Accept" className="p-1.5 rounded-lg bg-violet-600 text-white cursor-pointer"><Check className="w-3.5 h-3.5" /></button>
                  <button type="button" onClick={() => respond(r.id, false)} aria-label="Decline" className="p-1.5 rounded-lg bg-white/10 text-slate-200 cursor-pointer"><X className="w-3.5 h-3.5" /></button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div>
        <p className="text-xs font-bold text-slate-300 mb-2">Your friends ({friends.length})</p>
        {friends.length === 0 ? (
          <p className="text-xs text-slate-500 bg-white/5 rounded-2xl p-4">No friends yet. Search above, or show your QR code.</p>
        ) : (
          <div className="space-y-1">
            {friends.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => onOpenChat({ kind: 'friend', id: f.id, name: f.name })}
                className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-2xl hover:bg-white/5 text-left cursor-pointer"
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <img src={f.avatar} alt="" className="w-10 h-10 rounded-full object-cover" />
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-white truncate">{f.name}</span>
                    <span className="block text-[11px] text-slate-400 truncate">{f.handle}</span>
                  </span>
                </span>
                <MessageSquare className="w-4 h-4 text-violet-400 shrink-0" />
              </button>
            ))}
          </div>
        )}
      </div>

      {error && <p className="text-xs text-rose-400">{error}</p>}
    </div>
  );
};
