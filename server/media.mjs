// Albums (with sharing), photo files, and feed posts.
import { db, save, newId, saveBlob, loadBlob, deleteBlob } from './store.mjs';
import { HttpError, isNonEmptyString } from './lib.mjs';
import { SEED_NOTES } from './library-seed.mjs';

const IMAGE = /^data:image\/(jpeg|png|webp);base64,/;
const MAX_IMAGE = 1_500_000;
const VISIBILITY = ['private', 'friends', 'group', 'people'];

const userById = (id) => db().users.find((u) => u.id === id);
const brief = (u) => (u ? { id: u.id, name: u.name, handle: u.handle, avatar: u.avatar } : null);
const friendIds = (uid) =>
  db()
    .friendships.filter((f) => f.status === 'accepted' && (f.a === uid || f.b === uid))
    .map((f) => (f.a === uid ? f.b : f.a));
const isMember = (uid, groupId) => {
  const g = db().groups.find((x) => x.id === groupId);
  return Boolean(g && g.members.includes(uid));
};

// Who may open an album
const canSeeAlbum = (album, uid) => {
  if (album.ownerId === uid) return true;
  if (album.visibility === 'friends') return friendIds(album.ownerId).includes(uid);
  if (album.visibility === 'group') return isMember(uid, album.groupId);
  if (album.visibility === 'people') return album.sharedWith.includes(uid);
  return false;
};

// Who may open a photo: a post photo follows the post author's friends, an album photo follows the album
const canSeePhoto = (photo, uid) => {
  if (photo.ownerId === uid) return true;
  // Kalakal item photos are visible to any logged-in user, so buyers can see them
  if (photo.listingId) return true;
  if (photo.songOf) return true;
  // Library files are shared with every logged-in user, like Kalakal photos
  if (photo.libraryOf) return true;
  // Reel videos are shown to every logged-in user
  if (photo.reelOf) return true;
  if (!photo.albumId) return friendIds(photo.ownerId).includes(uid);
  const album = db().albums.find((a) => a.id === photo.albumId);
  return Boolean(album && canSeeAlbum(album, uid));
};

const parseImage = (value) => {
  if (typeof value !== 'string' || !IMAGE.test(value)) throw new HttpError(400, 'Send a JPG, PNG, or WebP photo.');
  if (value.length > MAX_IMAGE) throw new HttpError(400, 'The photo is too large. Try a smaller picture.');
  return value;
};

const storePhoto = async ({ ownerId, albumId, image, caption }) => {
  const photo = { id: newId(), ownerId, albumId, caption, createdAt: new Date().toISOString() };
  await saveBlob(photo.id, image);
  db().photos.push(photo);
  return photo;
};

const removePhoto = async (photo) => {
  await deleteBlob(photo.id);
  db().photos = db().photos.filter((x) => x.id !== photo.id);
};

// Checks a sharing choice and returns it in a clean form
const shareChoice = (body, uid) => {
  const visibility = VISIBILITY.includes(body.visibility) ? body.visibility : 'private';
  let groupId = null;
  let sharedWith = [];
  if (visibility === 'group') {
    groupId = typeof body.groupId === 'string' ? body.groupId : '';
    if (!isMember(uid, groupId)) throw new HttpError(400, 'Choose a group you are a member of.');
  }
  if (visibility === 'people') {
    const ids = Array.isArray(body.sharedWith) ? body.sharedWith.filter((x) => typeof x === 'string').slice(0, 50) : [];
    const friends = new Set(friendIds(uid));
    sharedWith = ids.filter((id) => friends.has(id));
    if (sharedWith.length === 0) throw new HttpError(400, 'Pick at least one friend to share with.');
  }
  return { visibility, groupId, sharedWith };
};

const albumView = (a, uid) => ({
  id: a.id,
  title: a.title,
  visibility: a.visibility,
  groupId: a.groupId,
  sharedWith: a.sharedWith,
  owner: brief(userById(a.ownerId)),
  mine: a.ownerId === uid,
  photoCount: db().photos.filter((p) => p.albumId === a.id).length,
});

// ---------- albums ----------

const listAlbums = async ({ user }) => ({
  albums: db().albums.filter((a) => canSeeAlbum(a, user.id)).map((a) => albumView(a, user.id)),
});

const createAlbum = async ({ user, body }) => {
  const title = isNonEmptyString(body.title, 60) ? body.title.trim() : '';
  if (title.length < 2) throw new HttpError(400, 'Album name must be 2 to 60 characters.');
  const choice = shareChoice(body, user.id);
  const album = { id: newId(), ownerId: user.id, title, ...choice, createdAt: new Date().toISOString() };
  db().albums.push(album);
  save();
  return { album: albumView(album, user.id) };
};

const findAlbum = (id) => db().albums.find((a) => a.id === id);

const updateAlbum = async ({ user, body }) => {
  const album = findAlbum(body.albumId);
  if (!album) throw new HttpError(404, 'Album not found.');
  if (album.ownerId !== user.id) throw new HttpError(403, 'Only the owner can change this album.');
  if (typeof body.title === 'string' && body.title.trim().length >= 2) album.title = body.title.trim().slice(0, 60);
  if (body.visibility !== undefined) Object.assign(album, shareChoice(body, user.id));
  save();
  return { album: albumView(album, user.id) };
};

const deleteAlbum = async ({ user, body }) => {
  const album = findAlbum(body.albumId);
  if (!album) throw new HttpError(404, 'Album not found.');
  if (album.ownerId !== user.id) throw new HttpError(403, 'Only the owner can delete this album.');
  for (const photo of db().photos.filter((p) => p.albumId === album.id)) await removePhoto(photo);
  db().albums = db().albums.filter((a) => a.id !== album.id);
  save();
  return { ok: true };
};

const getAlbum = async ({ user, params }) => {
  const album = findAlbum(params.albumId);
  if (!album || !canSeeAlbum(album, user.id)) throw new HttpError(404, 'Album not found.');
  const photos = db()
    .photos.filter((p) => p.albumId === album.id)
    .map((p) => ({ id: p.id, caption: p.caption, createdAt: p.createdAt }));
  return { album: albumView(album, user.id), photos };
};

const addAlbumPhoto = async ({ user, params, body }) => {
  const album = findAlbum(params.albumId);
  if (!album) throw new HttpError(404, 'Album not found.');
  if (album.ownerId !== user.id) throw new HttpError(403, 'Only the owner can add photos to this album.');
  const image = parseImage(body.image);
  const caption = typeof body.caption === 'string' ? body.caption.trim().slice(0, 200) : '';
  const photo = await storePhoto({ ownerId: user.id, albumId: album.id, image, caption });
  save();
  return { photo: { id: photo.id, caption: photo.caption, createdAt: photo.createdAt } };
};

const deletePhoto = async ({ user, body }) => {
  const photo = db().photos.find((p) => p.id === body.photoId);
  if (!photo) throw new HttpError(404, 'Photo not found.');
  if (photo.ownerId !== user.id) throw new HttpError(403, 'You can only delete your own photos.');
  await removePhoto(photo);
  save();
  return { ok: true };
};

// Returns the image file (data URL) if the user may see it
const getPhoto = async ({ user, params }) => {
  const photo = db().photos.find((p) => p.id === params.photoId);
  if (!photo || !canSeePhoto(photo, user.id)) throw new HttpError(404, 'Photo not found.');
  const image = await loadBlob(photo.id);
  if (!image) throw new HttpError(404, 'Photo not found.');
  return { image };
};

// ---------- feed posts ----------

const postView = (post, uid) => {
  const photo = post.photoId ? db().photos.find((p) => p.id === post.photoId) : null;
  return {
    id: post.id,
    author: brief(userById(post.authorId)),
    content: post.content,
    photoId: photo ? photo.id : null,
    createdAt: post.createdAt,
    mine: post.authorId === uid,
  };
};

const listPosts = async ({ user }) => {
  const visible = new Set([user.id, ...friendIds(user.id)]);
  const posts = db()
    .posts.filter((p) => visible.has(p.authorId))
    .slice(-50)
    .reverse()
    .map((p) => postView(p, user.id));
  return { posts };
};

const createPost = async ({ user, body }) => {
  const content = typeof body.content === 'string' ? body.content.trim() : '';
  const hasPhoto = typeof body.photo === 'string' && body.photo.length > 0;
  if (!content && !hasPhoto) throw new HttpError(400, 'Write something or attach a photo.');
  if (content.length > 2000) throw new HttpError(400, 'Post must be up to 2000 characters.');
  let photoId = null;
  if (hasPhoto) {
    const photo = await storePhoto({ ownerId: user.id, albumId: null, image: parseImage(body.photo), caption: '' });
    photoId = photo.id;
  }
  const post = { id: newId(), authorId: user.id, content, photoId, createdAt: new Date().toISOString() };
  db().posts.push(post);
  save();
  return { post: postView(post, user.id) };
};

const deletePost = async ({ user, body }) => {
  const post = db().posts.find((p) => p.id === body.postId);
  if (!post) throw new HttpError(404, 'Post not found.');
  if (post.authorId !== user.id) throw new HttpError(403, 'You can only delete your own posts.');
  if (post.photoId) {
    const photo = db().photos.find((p) => p.id === post.photoId);
    if (photo) await removePhoto(photo);
  }
  db().posts = db().posts.filter((p) => p.id !== post.id);
  save();
  return { ok: true };
};


// ---------- Kalakal (buy and sell) ----------

const CONDITIONS = ['Bago', 'Gamit na'];

const listingView = (l, uid) => ({
  id: l.id,
  title: l.title,
  price: l.price,
  category: l.category,
  condition: l.condition,
  location: l.location,
  description: l.description,
  status: l.status,
  photoId: l.photoId,
  seller: brief(userById(l.sellerId)),
  mine: l.sellerId === uid,
  createdAt: l.createdAt,
});

const listMarket = async ({ user, query }) => {
  const q = (query.get('q') || '').trim().toLowerCase();
  const cat = (query.get('category') || '').trim();
  const items = db()
    .listings.filter((l) => (l.status === 'available' || l.sellerId === user.id))
    .filter((l) => !cat || l.category === cat)
    .filter((l) => !q || l.title.toLowerCase().includes(q) || l.description.toLowerCase().includes(q))
    .slice()
    .reverse()
    .slice(0, 100)
    .map((l) => listingView(l, user.id));
  return { listings: items };
};

const createListing = async ({ user, body }) => {
  const title = isNonEmptyString(body.title, 80) ? body.title.trim() : '';
  if (title.length < 3) throw new HttpError(400, 'Item name must be 3 to 80 characters.');
  const price = Number(body.price);
  if (!Number.isFinite(price) || price < 1 || price > 100000000) throw new HttpError(400, 'Enter a price of at least ₱1.');
  const category = typeof body.category === 'string' && body.category.trim() ? body.category.trim().slice(0, 40) : 'Other';
  const condition = CONDITIONS.includes(body.condition) ? body.condition : 'Gamit na';
  const description = typeof body.description === 'string' ? body.description.trim().slice(0, 1000) : '';
  const location = typeof body.location === 'string' ? body.location.trim().slice(0, 80) : '';

  const listingId = newId();
  let photoId = null;
  if (typeof body.image === 'string' && body.image) {
    const photo = await storePhoto({ ownerId: user.id, albumId: null, image: parseImage(body.image), caption: '' });
    photo.listingId = listingId;
    photoId = photo.id;
  }
  const listing = {
    id: listingId,
    sellerId: user.id,
    title,
    price,
    category,
    condition,
    location,
    description,
    photoId,
    status: 'available',
    createdAt: new Date().toISOString(),
  };
  db().listings.push(listing);
  save();
  return { listing: listingView(listing, user.id) };
};

const findListing = (id) => db().listings.find((l) => l.id === id);

const setListingStatus = async ({ user, body }) => {
  const listing = findListing(body.listingId);
  if (!listing) throw new HttpError(404, 'Item not found.');
  if (listing.sellerId !== user.id) throw new HttpError(403, 'Only the seller can change this item.');
  listing.status = body.status === 'sold' ? 'sold' : 'available';
  save();
  return { listing: listingView(listing, user.id) };
};

const deleteListing = async ({ user, body }) => {
  const listing = findListing(body.listingId);
  if (!listing) throw new HttpError(404, 'Item not found.');
  if (listing.sellerId !== user.id) throw new HttpError(403, 'Only the seller can delete this item.');
  if (listing.photoId) {
    const photo = db().photos.find((x) => x.id === listing.photoId);
    if (photo) await removePhoto(photo);
  }
  db().listings = db().listings.filter((l) => l.id !== listing.id);
  save();
  return { ok: true };
};

// ---------- My background (the user's own image, GIF, or MP4) ----------

const BACKGROUND = /^data:(image\/(?:jpeg|png|gif|webp)|video\/mp4);base64,[A-Za-z0-9+/=]+$/;

const setBackground = async ({ user, body }) => {
  const image = typeof body.image === 'string' ? body.image : '';
  if (!BACKGROUND.test(image)) throw new HttpError(400, 'Use a JPG, PNG, GIF, WebP, or MP4 file.');
  if (image.length > 6_000_000) throw new HttpError(400, 'The file is too large. Keep it under about 4 MB.');
  const photo = await storePhoto({ ownerId: user.id, albumId: null, image, caption: '' });
  if (user.backgroundId) {
    const old = db().photos.find((x) => x.id === user.backgroundId);
    if (old) await removePhoto(old);
  }
  user.backgroundId = photo.id;
  save();
  return { backgroundId: photo.id };
};

const clearBackground = async ({ user }) => {
  if (user.backgroundId) {
    const old = db().photos.find((x) => x.id === user.backgroundId);
    if (old) await removePhoto(old);
  }
  user.backgroundId = null;
  save();
  return { ok: true };
};

// ---------- My profile song (an MP3 or audio file from the phone) ----------

const SONG = /^data:(audio\/(?:mpeg|mp3|mp4|x-m4a|aac|ogg|wav|x-wav));base64,[A-Za-z0-9+/=]+$/;

const setSongFile = async ({ user, body }) => {
  const audio = typeof body.audio === 'string' ? body.audio : '';
  if (!SONG.test(audio)) throw new HttpError(400, 'Use an MP3, M4A, AAC, OGG, or WAV file.');
  if (audio.length > 8_000_000) throw new HttpError(400, 'The song is too large. Keep it under about 5 MB.');
  const photo = await storePhoto({ ownerId: user.id, albumId: null, image: audio, caption: '' });
  photo.songOf = user.id;
  if (user.songFileId) {
    const old = db().photos.find((x) => x.id === user.songFileId);
    if (old) await removePhoto(old);
  }
  user.songFileId = photo.id;
  save();
  return { songFileId: photo.id };
};

const clearSongFile = async ({ user }) => {
  if (user.songFileId) {
    const old = db().photos.find((x) => x.id === user.songFileId);
    if (old) await removePhoto(old);
  }
  user.songFileId = null;
  save();
  return { ok: true };
};

// ---------- Library (study materials sorted by subject) ----------

const LIBRARY_CATEGORIES = ['Math', 'English', 'Science', 'History', 'Filipino', 'Computer', 'Other'];
const LIBRARY_LEVELS = ['Elementary', 'High School', 'College'];
const LIBRARY_FILE = /^data:(application\/pdf|image\/(?:jpeg|png|webp));base64,[A-Za-z0-9+/=]+$/;

const libraryView = (it, uid) => ({
  id: it.id,
  title: it.title,
  category: it.category,
  level: it.level || 'College',
  description: it.description,
  fileName: it.fileName,
  fileType: it.fileType,
  photoId: it.photoId,
  uploader: brief(userById(it.uploaderId)),
  mine: it.uploaderId === uid,
  createdAt: it.createdAt,
});

const listLibrary = async ({ user, query }) => {
  const cat = (query.get('category') || '').trim();
  const level = (query.get('level') || '').trim();
  // Starter notes come first, then what members uploaded
  const seeds = SEED_NOTES.map((n) => ({
    id: n.id,
    title: n.title,
    category: n.category,
    level: n.level,
    description: n.description,
    body: n.body,
    fileName: 'Starter note',
    fileType: 'text/plain',
    photoId: null,
    uploader: { id: 'friendora', name: 'Friendora Library', avatar: '' },
    mine: false,
    createdAt: '2027-01-01T00:00:00.000Z',
    seed: true,
  }));
  const uploaded = db().library.slice().reverse().map((it) => libraryView(it, user.id));
  const items = [...seeds, ...uploaded]
    .filter((it) => !cat || it.category === cat)
    .filter((it) => !level || it.level === level);
  return { categories: LIBRARY_CATEGORIES, levels: LIBRARY_LEVELS, items };
};

const addLibraryItem = async ({ user, body }) => {
  const title = isNonEmptyString(body.title, 100) ? body.title.trim() : '';
  if (title.length < 3) throw new HttpError(400, 'Title must be 3 to 100 characters.');
  const category = LIBRARY_CATEGORIES.includes(body.category) ? body.category : 'Other';
  const level = LIBRARY_LEVELS.includes(body.level) ? body.level : 'College';
  const description = typeof body.description === 'string' ? body.description.trim().slice(0, 500) : '';
  const fileName = typeof body.fileName === 'string' ? body.fileName.trim().slice(0, 120) : 'file';
  const file = typeof body.file === 'string' ? body.file : '';
  if (!LIBRARY_FILE.test(file)) throw new HttpError(400, 'Upload a PDF, JPG, PNG, or WebP file.');
  if (file.length > 8_000_000) throw new HttpError(400, 'The file is too large. Keep it under about 5 MB.');

  const itemId = newId();
  const photo = await storePhoto({ ownerId: user.id, albumId: null, image: file, caption: '' });
  photo.libraryOf = itemId;
  const item = {
    id: itemId,
    uploaderId: user.id,
    title,
    category,
    level,
    description,
    fileName,
    fileType: file.slice(5, file.indexOf(';')),
    photoId: photo.id,
    createdAt: new Date().toISOString(),
  };
  db().library.push(item);
  save();
  return { item: libraryView(item, user.id) };
};

const deleteLibraryItem = async ({ user, body }) => {
  const item = db().library.find((it) => it.id === body.itemId);
  if (!item) throw new HttpError(404, 'Item not found.');
  if (item.uploaderId !== user.id) throw new HttpError(403, 'Only the uploader can delete this item.');
  const photo = db().photos.find((x) => x.id === item.photoId);
  if (photo) await removePhoto(photo);
  db().library = db().library.filter((it) => it.id !== item.id);
  save();
  return { ok: true };
};

// ---------- Library search (matches what the user types against titles, subjects, and text) ----------

const STOP = new Set(['the', 'a', 'an', 'of', 'and', 'or', 'to', 'in', 'on', 'for', 'about', 'what', 'is', 'are', 'me', 'i', 'want', 'need', 'book', 'books', 'ang', 'ng', 'sa', 'si', 'mga', 'para', 'ko', 'gusto', 'hanap', 'ko', 'with', 'my']);

const allLibraryItems = () => [
  ...SEED_NOTES.map((n) => ({ id: n.id, title: n.title, category: n.category, level: n.level, description: n.description, body: n.body, fileType: 'text/plain', photoId: null, seed: true, uploader: { id: 'friendora', name: 'Friendora Library', avatar: '' }, mine: false, createdAt: '2027-01-01T00:00:00.000Z' })),
  ...db().library.slice().reverse().map((it) => ({ ...libraryView(it, null), body: undefined })),
];

const searchLibrary = async ({ user, query }) => {
  const q = (query.get('q') || '').trim().toLowerCase();
  const terms = q.split(/[^a-z0-9ñ]+/).filter((t) => t.length > 1 && !STOP.has(t));
  if (terms.length === 0) return { results: [] };
  const scored = allLibraryItems()
    .map((it) => {
      const title = it.title.toLowerCase();
      const meta = `${it.category} ${it.level}`.toLowerCase();
      const text = `${it.description || ''} ${it.body || ''}`.toLowerCase();
      let score = 0;
      for (const t of terms) {
        if (title.includes(t)) score += 3;
        if (meta.includes(t)) score += 2;
        if (text.includes(t)) score += 1;
      }
      return { it, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 20)
    .map((x) => ({ ...x.it, mine: x.it.uploader && x.it.uploader.id === user.id }));
  return { results: scored };
};

// ---------- Reels (short videos) ----------

const REEL_VIDEO = /^data:(video\/(?:mp4|webm));base64,[A-Za-z0-9+/=]+$/;

const reelView = (r, uid) => ({
  id: r.id,
  caption: r.caption,
  videoId: r.videoId,
  author: brief(userById(r.authorId)),
  mine: r.authorId === uid,
  likes: r.likes.length,
  liked: r.likes.includes(uid),
  comments: r.comments.slice(-50),
  views: r.views,
  createdAt: r.createdAt,
});

const listReels = async ({ user }) => ({
  reels: db().reels.slice().reverse().slice(0, 30).map((r) => reelView(r, user.id)),
});

const addReel = async ({ user, body }) => {
  const caption = typeof body.caption === 'string' ? body.caption.trim().slice(0, 300) : '';
  const video = typeof body.video === 'string' ? body.video : '';
  if (!REEL_VIDEO.test(video)) throw new HttpError(400, 'Upload an MP4 or WebM video.');
  if (video.length > 8_000_000) throw new HttpError(400, 'The video is too large. Keep it under about 5 MB, or a short clip.');
  const reelId = newId();
  const photo = await storePhoto({ ownerId: user.id, albumId: null, image: video, caption: '' });
  photo.reelOf = reelId;
  const reel = { id: reelId, authorId: user.id, caption, videoId: photo.id, likes: [], comments: [], views: 0, createdAt: new Date().toISOString() };
  db().reels.push(reel);
  save();
  return { reel: reelView(reel, user.id) };
};

const findReel = (id) => db().reels.find((r) => r.id === id);

const likeReel = async ({ user, body }) => {
  const reel = findReel(body.reelId);
  if (!reel) throw new HttpError(404, 'Reel not found.');
  if (reel.likes.includes(user.id)) reel.likes = reel.likes.filter((id) => id !== user.id);
  else reel.likes.push(user.id);
  save();
  return { reel: reelView(reel, user.id) };
};

const countReelView = async ({ user, body }) => {
  const reel = findReel(body.reelId);
  if (!reel) throw new HttpError(404, 'Reel not found.');
  reel.views += 1;
  save();
  return { views: reel.views, mine: user.id === reel.authorId };
};

const commentReel = async ({ user, body }) => {
  const reel = findReel(body.reelId);
  if (!reel) throw new HttpError(404, 'Reel not found.');
  const text = typeof body.text === 'string' ? body.text.trim() : '';
  if (text.length < 1 || text.length > 300) throw new HttpError(400, 'Write a comment of up to 300 characters.');
  reel.comments.push({ id: newId(), userId: user.id, name: user.name, text, createdAt: new Date().toISOString() });
  save();
  return { reel: reelView(reel, user.id) };
};

const deleteReel = async ({ user, body }) => {
  const reel = findReel(body.reelId);
  if (!reel) throw new HttpError(404, 'Reel not found.');
  if (reel.authorId !== user.id) throw new HttpError(403, 'Only the creator can delete this reel.');
  const photo = db().photos.find((x) => x.id === reel.videoId);
  if (photo) await removePhoto(photo);
  db().reels = db().reels.filter((r) => r.id !== reel.id);
  save();
  return { ok: true };
};

export const mediaRoutes = [
  { method: 'GET', path: '/api/albums', auth: true, fn: listAlbums },
  { method: 'POST', path: '/api/albums', auth: true, fn: createAlbum },
  { method: 'POST', path: '/api/albums/update', auth: true, fn: updateAlbum },
  { method: 'POST', path: '/api/albums/delete', auth: true, fn: deleteAlbum },
  { method: 'GET', path: '/api/albums/:albumId', auth: true, fn: getAlbum },
  { method: 'POST', path: '/api/albums/:albumId/photos', auth: true, fn: addAlbumPhoto },
  { method: 'POST', path: '/api/photos/delete', auth: true, fn: deletePhoto },
  { method: 'GET', path: '/api/photos/:photoId', auth: true, fn: getPhoto },
  { method: 'GET', path: '/api/posts', auth: true, fn: listPosts },
  { method: 'POST', path: '/api/posts', auth: true, fn: createPost },
  { method: 'POST', path: '/api/posts/delete', auth: true, fn: deletePost },
  { method: 'POST', path: '/api/me/background', auth: true, fn: setBackground },
  { method: 'POST', path: '/api/me/background/delete', auth: true, fn: clearBackground },
  { method: 'POST', path: '/api/me/song-file', auth: true, fn: setSongFile },
  { method: 'POST', path: '/api/me/song-file/delete', auth: true, fn: clearSongFile },
  { method: 'GET', path: '/api/reels', auth: true, fn: listReels },
  { method: 'POST', path: '/api/reels', auth: true, fn: addReel },
  { method: 'POST', path: '/api/reels/like', auth: true, fn: likeReel },
  { method: 'POST', path: '/api/reels/view', auth: true, fn: countReelView },
  { method: 'POST', path: '/api/reels/comment', auth: true, fn: commentReel },
  { method: 'POST', path: '/api/reels/delete', auth: true, fn: deleteReel },
  { method: 'GET', path: '/api/library/search', auth: true, fn: searchLibrary },
  { method: 'GET', path: '/api/library', auth: true, fn: listLibrary },
  { method: 'POST', path: '/api/library', auth: true, fn: addLibraryItem },
  { method: 'POST', path: '/api/library/delete', auth: true, fn: deleteLibraryItem },
  { method: 'GET', path: '/api/market', auth: true, fn: listMarket },
  { method: 'POST', path: '/api/market', auth: true, fn: createListing },
  { method: 'POST', path: '/api/market/status', auth: true, fn: setListingStatus },
  { method: 'POST', path: '/api/market/delete', auth: true, fn: deleteListing },
];
