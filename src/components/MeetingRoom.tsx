import React, { useEffect, useRef, useState } from 'react';
import { Video, Mic, MicOff, VideoOff, PhoneOff, Plus, LogIn, Users } from 'lucide-react';
import { UserProfile } from '../types';
import { api, errorMessage } from '../utils/api';

interface Member { id: string; name: string }
interface Peer { pc: RTCPeerConnection }

// Group call for up to 6 people. Each pair of people connects directly (peer to peer).
export const MeetingRoom: React.FC<{ user: UserProfile }> = ({ user }) => {
  const [code, setCode] = useState<string | null>(null);
  const [joinCode, setJoinCode] = useState('');
  const [members, setMembers] = useState<Member[]>([]);
  const [remote, setRemote] = useState<Record<string, MediaStream>>({});
  const [mic, setMic] = useState(true);
  const [cam, setCam] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const localRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const peers = useRef<Map<string, Peer>>(new Map());
  const iceRef = useRef<RTCIceServer[]>([]);
  const cursor = useRef(0);
  const codeRef = useRef<string | null>(null);
  const namesRef = useRef<Record<string, string>>({});

  const sendSignal = (to: string, type: 'offer' | 'answer' | 'ice', payload: unknown) =>
    api('POST', `/api/calls/${codeRef.current}/signal`, { to, type, payload }).catch(() => undefined);

  const dropPeer = (id: string) => {
    const p = peers.current.get(id);
    if (p) p.pc.close();
    peers.current.delete(id);
    setRemote((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  };

  const makePeer = (id: string): RTCPeerConnection => {
    const pc = new RTCPeerConnection({ iceServers: iceRef.current });
    streamRef.current?.getTracks().forEach((t) => pc.addTrack(t, streamRef.current as MediaStream));
    pc.onicecandidate = (e) => {
      if (e.candidate) sendSignal(id, 'ice', e.candidate.toJSON());
    };
    pc.ontrack = (e) => {
      const stream = e.streams[0];
      setRemote((prev) => ({ ...prev, [id]: stream }));
    };
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'failed' || pc.connectionState === 'closed') dropPeer(id);
    };
    peers.current.set(id, { pc });
    return pc;
  };

  const startCamera = async () => {
    if (streamRef.current) return;
    streamRef.current = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
    if (localRef.current) localRef.current.srcObject = streamRef.current;
  };

  const stopEverything = () => {
    peers.current.forEach((p) => p.pc.close());
    peers.current.clear();
    setRemote({});
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  };

  // Polls the meeting: who is here, and the connection messages sent to me
  useEffect(() => {
    if (!code) return;
    codeRef.current = code;
    const tick = async () => {
      try {
        const st = await api<{ members: Member[]; signals: { from: string; type: string; payload: string }[]; cursor: number }>(
          'GET',
          `/api/calls/${code}/state?since=${cursor.current}`
        );
        cursor.current = st.cursor;
        const others = st.members.filter((m) => m.id !== user.id);
        st.members.forEach((m) => (namesRef.current[m.id] = m.name));
        setMembers(st.members);

        // Remove people who left
        peers.current.forEach((_, id) => {
          if (!others.find((m) => m.id === id)) dropPeer(id);
        });

        // The person with the smaller id starts the connection, so both sides never start at once
        for (const m of others) {
          if (!peers.current.has(m.id) && user.id < m.id) {
            const pc = makePeer(m.id);
            const offer = await pc.createOffer();
            await pc.setLocalDescription(offer);
            sendSignal(m.id, 'offer', { sdp: offer.sdp });
          }
        }

        // Handle the messages in order
        for (const s of st.signals) {
          const data = JSON.parse(s.payload);
          if (s.type === 'offer') {
            const pc = peers.current.get(s.from)?.pc ?? makePeer(s.from);
            await pc.setRemoteDescription({ type: 'offer', sdp: data.sdp });
            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);
            sendSignal(s.from, 'answer', { sdp: answer.sdp });
          } else if (s.type === 'answer') {
            const pc = peers.current.get(s.from)?.pc;
            if (pc && pc.signalingState === 'have-local-offer') {
              await pc.setRemoteDescription({ type: 'answer', sdp: data.sdp });
            }
          } else if (s.type === 'ice') {
            const pc = peers.current.get(s.from)?.pc;
            if (pc && pc.remoteDescription) await pc.addIceCandidate(data);
          }
        }
      } catch (err) {
        setError(errorMessage(err));
      }
    };
    tick();
    const timer = window.setInterval(tick, 1500);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code]);

  // Show my own camera once the meeting screen is on the page
  useEffect(() => {
    if (code && localRef.current && streamRef.current) localRef.current.srcObject = streamRef.current;
  }, [code]);

  // Leave the meeting when this screen closes
  useEffect(() => {
    return () => {
      if (codeRef.current) api('POST', '/api/calls/leave', { code: codeRef.current }).catch(() => undefined);
      stopEverything();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const start = async (mode: 'create' | 'join') => {
    setBusy(true);
    setError(null);
    try {
      await startCamera();
      const { iceServers } = await api<{ iceServers: RTCIceServer[] }>('GET', '/api/calls/ice');
      iceRef.current = iceServers;
      const d =
        mode === 'create'
          ? await api<{ code: string; members: Member[] }>('POST', '/api/calls/create', {})
          : await api<{ code: string; members: Member[] }>('POST', '/api/calls/join', { code: joinCode.trim().toUpperCase() });
      cursor.current = 0;
      setCode(d.code);
      codeRef.current = d.code;
    } catch (err) {
      setError(errorMessage(err));
      stopEverything();
    } finally {
      setBusy(false);
    }
  };

  const leave = async () => {
    if (codeRef.current) await api('POST', '/api/calls/leave', { code: codeRef.current }).catch(() => undefined);
    stopEverything();
    setCode(null);
    codeRef.current = null;
    setMembers([]);
    setMic(true);
    setCam(true);
  };

  const toggleMic = () => {
    const next = !mic;
    streamRef.current?.getAudioTracks().forEach((t) => (t.enabled = next));
    setMic(next);
  };

  const toggleCam = () => {
    const next = !cam;
    streamRef.current?.getVideoTracks().forEach((t) => (t.enabled = next));
    setCam(next);
  };

  if (!code) {
    return (
      <div className="bg-white rounded-3xl p-5 shadow-xs border border-slate-200/80 mb-6 space-y-5">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2"><Video className="w-5 h-5 text-teal-600" /> Meet</h2>
          <p className="text-xs text-slate-500 mt-1">Group call for up to 6 people. Start a meeting, then share the code.</p>
        </div>
        <button type="button" disabled={busy} onClick={() => start('create')} className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl text-sm font-bold text-white bg-gradient-to-r from-teal-500 to-cyan-600 disabled:opacity-50 cursor-pointer">
          <Plus className="w-4 h-4" /> Start a meeting
        </button>
        <div className="flex gap-2">
          <input type="text" value={joinCode} onChange={(e) => setJoinCode(e.target.value)} maxLength={6} placeholder="Meeting code" className="flex-1 text-sm p-2.5 rounded-xl border border-slate-200 uppercase focus:outline-none focus:border-teal-500" />
          <button type="button" disabled={busy || joinCode.trim().length < 6} onClick={() => start('join')} className="flex items-center gap-1.5 px-4 rounded-xl text-sm font-bold text-teal-700 bg-teal-50 border border-teal-100 disabled:opacity-40 cursor-pointer">
            <LogIn className="w-4 h-4" /> Join
          </button>
        </div>
        {error && <p className="text-xs font-medium text-rose-600">{error}</p>}
        <p className="text-[11px] text-slate-500">Allow camera and microphone when the phone or browser asks.</p>
      </div>
    );
  }

  const remoteIds = Object.keys(remote);
  return (
    <div className="bg-white rounded-3xl p-4 shadow-xs border border-slate-200/80 mb-6 space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-extrabold text-slate-900">Meeting code: <span className="text-teal-700 tracking-widest">{code}</span></p>
          <p className="text-[11px] text-slate-500 flex items-center gap-1"><Users className="w-3 h-3" /> {members.length} of 6 people</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="relative rounded-2xl overflow-hidden bg-slate-900 aspect-video">
          <video ref={localRef} autoPlay playsInline muted className="w-full h-full object-cover" />
          <span className="absolute bottom-1 left-2 text-[10px] font-bold text-white">You</span>
        </div>
        {remoteIds.map((id) => (
          <RemoteTile key={id} name={namesRef.current[id] ?? 'Guest'} stream={remote[id]} />
        ))}
      </div>

      {members.length < 2 && <p className="text-xs text-slate-500 text-center">Waiting for others. Share the code above.</p>}
      {error && <p className="text-xs font-medium text-rose-600">{error}</p>}

      <div className="flex items-center justify-center gap-3 pt-1">
        <button type="button" onClick={toggleMic} aria-label={mic ? 'Mute' : 'Unmute'} className={`p-3 rounded-full cursor-pointer ${mic ? 'bg-slate-100 text-slate-800' : 'bg-rose-100 text-rose-700'}`}>
          {mic ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
        </button>
        <button type="button" onClick={toggleCam} aria-label={cam ? 'Turn camera off' : 'Turn camera on'} className={`p-3 rounded-full cursor-pointer ${cam ? 'bg-slate-100 text-slate-800' : 'bg-rose-100 text-rose-700'}`}>
          {cam ? <Video className="w-5 h-5" /> : <VideoOff className="w-5 h-5" />}
        </button>
        <button type="button" onClick={leave} aria-label="Leave meeting" className="p-3 rounded-full bg-rose-600 text-white cursor-pointer">
          <PhoneOff className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
};

const RemoteTile: React.FC<{ name: string; stream: MediaStream }> = ({ name, stream }) => {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.srcObject = stream;
  }, [stream]);
  return (
    <div className="relative rounded-2xl overflow-hidden bg-slate-900 aspect-video">
      <video ref={ref} autoPlay playsInline className="w-full h-full object-cover" />
      <span className="absolute bottom-1 left-2 text-[10px] font-bold text-white">{name}</span>
    </div>
  );
};
