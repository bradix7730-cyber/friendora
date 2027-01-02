// Group calls (up to 6 people). Meetings live in memory and end when everyone leaves.
import { HttpError } from './lib.mjs';

const MAX_PEOPLE = 6;
const ALIVE_MS = 20000;
const ROOMS = new Map();

const makeCode = () => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = '';
  for (let i = 0; i < 6; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return s;
};

const prune = (room) => {
  const now = Date.now();
  for (const [id, m] of room.members) if (now - m.seen > ALIVE_MS) room.members.delete(id);
  room.signals = room.signals.filter((s) => now - s.at < 60000).slice(-400);
};

const getRoom = (code) => {
  const room = ROOMS.get(String(code || '').toUpperCase());
  if (!room) throw new HttpError(404, 'No meeting with that code.');
  prune(room);
  return room;
};

const memberList = (room) => [...room.members.entries()].map(([id, m]) => ({ id, name: m.name }));

const createMeeting = async ({ user }) => {
  let code;
  do code = makeCode(); while (ROOMS.has(code));
  const room = { code, members: new Map(), signals: [], seq: 0 };
  room.members.set(user.id, { name: user.name, seen: Date.now() });
  ROOMS.set(code, room);
  return { code, members: memberList(room) };
};

const joinMeeting = async ({ user, body }) => {
  const room = getRoom(body.code);
  if (!room.members.has(user.id) && room.members.size >= MAX_PEOPLE) {
    throw new HttpError(400, 'This meeting is full. The limit is 6 people.');
  }
  room.members.set(user.id, { name: user.name, seen: Date.now() });
  return { code: room.code, members: memberList(room) };
};

const leaveMeeting = async ({ user, body }) => {
  const room = ROOMS.get(String(body.code || '').toUpperCase());
  if (room) {
    room.members.delete(user.id);
    if (room.members.size === 0) ROOMS.delete(room.code);
  }
  return { ok: true };
};

const meetingState = async ({ user, params, query }) => {
  const room = getRoom(params.code);
  if (!room.members.has(user.id)) throw new HttpError(403, 'Join the meeting first.');
  room.members.get(user.id).seen = Date.now();
  const since = Number(query.get('since') || 0);
  const signals = room.signals.filter((s) => s.to === user.id && s.id > since);
  return { members: memberList(room), signals, cursor: room.seq };
};

const sendSignal = async ({ user, params, body }) => {
  const room = getRoom(params.code);
  if (!room.members.has(user.id)) throw new HttpError(403, 'Join the meeting first.');
  const to = typeof body.to === 'string' ? body.to : '';
  if (!room.members.has(to)) throw new HttpError(400, 'That person left the meeting.');
  if (!['offer', 'answer', 'ice'].includes(body.type)) throw new HttpError(400, 'Unknown signal.');
  const payload = JSON.stringify(body.payload ?? null);
  if (payload.length > 60000) throw new HttpError(400, 'Signal too large.');
  room.seq += 1;
  room.signals.push({ id: room.seq, from: user.id, to, type: body.type, payload, at: Date.now() });
  return { ok: true };
};

// Free public STUN. A TURN relay can be added later with TURN_URLS, TURN_USERNAME, TURN_CREDENTIAL.
const iceServers = async () => {
  const servers = [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }];
  if (process.env.TURN_URLS) {
    servers.push({
      urls: process.env.TURN_URLS.split(',').map((s) => s.trim()).filter(Boolean),
      username: process.env.TURN_USERNAME || '',
      credential: process.env.TURN_CREDENTIAL || '',
    });
  }
  return { iceServers: servers };
};

export const callRoutes = [
  { method: 'GET', path: '/api/calls/ice', auth: true, fn: iceServers },
  { method: 'POST', path: '/api/calls/create', auth: true, fn: createMeeting },
  { method: 'POST', path: '/api/calls/join', auth: true, fn: joinMeeting },
  { method: 'POST', path: '/api/calls/leave', auth: true, fn: leaveMeeting },
  { method: 'GET', path: '/api/calls/:code/state', auth: true, fn: meetingState },
  { method: 'POST', path: '/api/calls/:code/signal', auth: true, fn: sendSignal },
];
