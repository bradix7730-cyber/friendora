// Pictures from text, using each user's own Cloudflare Workers AI token (their own free allowance).
import { db, save } from './store.mjs';
import { HttpError } from './lib.mjs';
import { encryptKey, decryptKey, assertSecretReady } from './keys.mjs';

const MODEL = '@cf/black-forest-labs/flux-1-schnell';
const DAILY_LIMIT = 20; // per user, as a safety limit

const today = () => new Date().toISOString().slice(0, 10);
const readKey = (user) => (user.imageKeyEnc ? JSON.parse(decryptKey(user.imageKeyEnc)) : null);

const saveImageKey = async ({ user, body }) => {
  const accountId = typeof body.accountId === 'string' ? body.accountId.trim() : '';
  const token = typeof body.token === 'string' ? body.token.trim() : '';
  if (!/^[a-f0-9]{32}$/i.test(accountId)) {
    throw new HttpError(400, 'The Account ID has 32 letters and numbers. Copy it from the Cloudflare dashboard.');
  }
  if (token.length < 20) throw new HttpError(400, 'Paste the API token from Cloudflare.');
  assertSecretReady();

  let res;
  try {
    res = await fetch('https://api.cloudflare.com/client/v4/user/tokens/verify', { headers: { Authorization: `Bearer ${token}` } });
  } catch {
    throw new HttpError(502, 'Could not reach Cloudflare to check the token. Try again.');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.success) {
    throw new HttpError(400, 'Cloudflare did not accept this token. Create a new one with the Workers AI permission.');
  }
  user.imageKeyEnc = encryptKey(JSON.stringify({ accountId, token }));
  save();
  return { ok: true };
};

const removeImageKey = async ({ user }) => {
  delete user.imageKeyEnc;
  save();
  return { ok: true };
};

const generateImage = async ({ user, body }) => {
  const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';
  if (prompt.length < 3) throw new HttpError(400, 'Describe the picture in a few words.');
  if (prompt.length > 500) throw new HttpError(400, 'Keep the description under 500 characters.');

  const key = readKey(user);
  if (!key) throw new HttpError(403, 'Add your own Cloudflare image key first, in Settings.');

  const t = today();
  if (user.imageDay !== t) {
    user.imageDay = t;
    user.imageCount = 0;
  }
  if ((user.imageCount || 0) >= DAILY_LIMIT) {
    throw new HttpError(429, `You reached today's limit of ${DAILY_LIMIT} pictures. Try again tomorrow.`);
  }

  let res;
  try {
    res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${key.accountId}/ai/run/${MODEL}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${key.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, steps: 4 }),
    });
  } catch {
    throw new HttpError(502, 'Could not reach the image service. Try again.');
  }
  if (!res.ok) {
    const msg = await res.text().catch(() => '');
    if (res.status === 429 || /neuron|quota|limit/i.test(msg)) {
      throw new HttpError(429, 'Your free Cloudflare image allowance is used up for today. It resets tomorrow.');
    }
    throw new HttpError(502, 'The picture could not be made. Check the token and try again.');
  }

  let image;
  const type = res.headers.get('content-type') || '';
  if (type.startsWith('image/')) {
    const buf = Buffer.from(await res.arrayBuffer());
    image = `data:${type};base64,${buf.toString('base64')}`;
  } else {
    const data = await res.json().catch(() => ({}));
    const b64 = data?.result?.image;
    if (typeof b64 !== 'string') throw new HttpError(502, 'No picture came back. Try a different description.');
    image = `data:image/png;base64,${b64}`;
  }

  user.imageCount = (user.imageCount || 0) + 1;
  save();
  return { image, remaining: DAILY_LIMIT - user.imageCount };
};

export const imageRoutes = [
  { method: 'POST', path: '/api/me/image-key', auth: true, fn: saveImageKey },
  { method: 'POST', path: '/api/me/image-key/delete', auth: true, fn: removeImageKey },
  { method: 'POST', path: '/api/ai/image', auth: true, fn: generateImage },
];
