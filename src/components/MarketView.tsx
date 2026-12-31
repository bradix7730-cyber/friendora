import React, { useEffect, useRef, useState } from 'react';
import { Plus, Search, X, Camera, Image as ImageIcon, MapPin, Trash2, MessageCircle, ShoppingBag, ArrowLeftRight } from 'lucide-react';
import { UserProfile } from '../types';
import { api, errorMessage, photoUrl } from '../utils/api';
import { compressImage } from '../utils/image';

export const MARKET_NAME = 'Swapify';
const CATEGORIES = ['Gadgets', 'Books & Notes', 'Clothes', 'Food', 'Services', 'Home', 'Other'];
const CONDITIONS = ['Bago', 'Gamit na'];

interface Listing {
  id: string;
  title: string;
  price: number;
  category: string;
  condition: string;
  location: string;
  description: string;
  status: 'available' | 'sold';
  photoId: string | null;
  seller: { id: string; name: string; avatar: string } | null;
  mine: boolean;
}

const peso = (n: number) => `₱${n.toLocaleString('en-PH')}`;

export const MarketView: React.FC<{ user: UserProfile }> = () => {
  const [items, setItems] = useState<Listing[]>([]);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [selling, setSelling] = useState(false);
  const [open, setOpen] = useState<Listing | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Sell form
  const [title, setTitle] = useState('');
  const [price, setPrice] = useState('');
  const [sellCategory, setSellCategory] = useState(CATEGORIES[0]);
  const [condition, setCondition] = useState(CONDITIONS[0]);
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [photo, setPhoto] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);

  const load = () => {
    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query.trim());
    if (category) params.set('category', category);
    api<{ listings: Listing[] }>('GET', `/api/market?${params.toString()}`)
      .then((d) => setItems(d.listings))
      .catch((err) => setError(errorMessage(err)));
  };

  useEffect(() => {
    const timer = window.setTimeout(load, 250);
    return () => window.clearTimeout(timer);
    // load reads query and category, which are the dependencies here
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, category]);

  const pickPhoto = async (file: File | undefined) => {
    if (!file) return;
    try {
      setPhoto(await compressImage(file, 1024, 0.8));
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const sell = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api('POST', '/api/market', {
        title: title.trim(),
        price: Number(price),
        category: sellCategory,
        condition,
        location: location.trim(),
        description: description.trim(),
        image: photo ?? undefined,
      });
      setTitle(''); setPrice(''); setLocation(''); setDescription(''); setPhoto(null);
      setSelling(false);
      setNotice('Your item is listed.');
      load();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const contactSeller = async (l: Listing) => {
    if (!l.seller) return;
    setError(null);
    try {
      await api('POST', '/api/messages', { to: l.seller.id, text: `Hi! Is "${l.title}" still available?` });
      setNotice(`Message sent to ${l.seller.name}. Check Messages.`);
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const setStatus = async (l: Listing, status: 'available' | 'sold') => {
    try {
      await api('POST', '/api/market/status', { listingId: l.id, status });
      setOpen(null);
      load();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const remove = async (l: Listing) => {
    try {
      await api('POST', '/api/market/delete', { listingId: l.id });
      setOpen(null);
      load();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  return (
    <div className="bg-white rounded-3xl p-5 shadow-xs border border-slate-200/80 mb-6">
      <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
        <div className="min-w-0">
          <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
            <ArrowLeftRight className="w-5 h-5 text-purple-600" /> {MARKET_NAME}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">Buy and sell with your barkada and school. Meet in a safe public place.</p>
        </div>
        <button type="button" onClick={() => setSelling(true)} className="shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-purple-600 to-indigo-600 cursor-pointer">
          <Plus className="w-3.5 h-3.5" /> Sell item
        </button>
      </div>

      <div className="relative mt-3">
        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={`Search ${MARKET_NAME}`}
          className="w-full text-xs pl-8 pr-3 py-2.5 bg-slate-50 rounded-full border border-slate-200 focus:outline-none focus:border-purple-500"
        />
      </div>

      <div className="flex gap-2 overflow-x-auto py-3">
        {['', ...CATEGORIES].map((c) => (
          <button
            key={c || 'all'}
            type="button"
            onClick={() => setCategory(c)}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border cursor-pointer ${
              category === c ? 'bg-purple-100 border-purple-200 text-purple-800' : 'bg-white border-slate-200 text-slate-700'
            }`}
          >
            {c || 'All'}
          </button>
        ))}
      </div>

      {notice && <p className="text-xs font-medium text-emerald-700 bg-emerald-50 rounded-xl px-3 py-2 mb-2">{notice}</p>}
      {error && <p className="text-xs font-medium text-rose-600 mb-2">{error}</p>}

      {items.length === 0 ? (
        <p className="text-xs text-slate-500 text-center py-12">No items yet. Press Sell item to post the first one.</p>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3">
          {items.map((l) => (
            <button key={l.id} type="button" onClick={() => setOpen(l)} className="text-left rounded-2xl border border-slate-200 overflow-hidden hover:border-purple-200 cursor-pointer bg-white">
              <div className="relative aspect-square bg-slate-100">
                {l.photoId ? (
                  <img src={photoUrl(l.photoId)} alt={l.title} className="w-full h-full object-cover" loading="lazy" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-slate-400"><ShoppingBag className="w-8 h-8" /></div>
                )}
                {l.status === 'sold' && (
                  <span className="absolute top-2 left-2 text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-900/80 text-white">SOLD</span>
                )}
              </div>
              <div className="p-2.5">
                <p className="text-sm font-extrabold text-slate-900">{peso(l.price)}</p>
                <p className="text-xs text-slate-800 truncate">{l.title}</p>
                <p className="text-[10px] text-slate-500 truncate flex items-center gap-1">
                  <MapPin className="w-2.5 h-2.5" /> {l.location || 'No location'}
                </p>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Item details */}
      {open && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-end sm:items-center justify-center p-3" onClick={() => setOpen(null)}>
          <div className="w-full max-w-md max-h-[90vh] overflow-y-auto bg-white rounded-3xl p-4 space-y-3" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <p className="text-sm font-bold text-slate-900">Item details</p>
              <button type="button" onClick={() => setOpen(null)} aria-label="Close" className="text-slate-500 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            {open.photoId ? (
              <img src={photoUrl(open.photoId)} alt={open.title} className="w-full max-h-72 object-contain rounded-2xl bg-slate-100" />
            ) : (
              <div className="w-full h-40 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400"><ShoppingBag className="w-10 h-10" /></div>
            )}
            <div>
              <p className="text-xl font-extrabold text-slate-900">{peso(open.price)}</p>
              <p className="text-sm text-slate-800">{open.title}</p>
              <p className="text-[11px] text-slate-500 mt-1">{open.category} • {open.condition} • {open.location || 'No location'}</p>
            </div>
            {open.description && <p className="text-xs text-slate-700 whitespace-pre-wrap">{open.description}</p>}
            {open.seller && (
              <div className="flex items-center gap-2 p-2 rounded-xl bg-slate-50">
                <img src={open.seller.avatar} alt="" className="w-8 h-8 rounded-full object-cover" />
                <p className="text-xs font-semibold text-slate-800">Seller: {open.seller.name}</p>
              </div>
            )}
            {!open.mine && open.status === 'available' && (
              <button type="button" onClick={() => contactSeller(open)} className="w-full flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-purple-600 to-indigo-600 cursor-pointer">
                <MessageCircle className="w-4 h-4" /> Message seller
              </button>
            )}
            {open.mine && (
              <div className="flex gap-2">
                <button type="button" onClick={() => setStatus(open, open.status === 'sold' ? 'available' : 'sold')} className="flex-1 py-2.5 rounded-xl text-xs font-bold text-purple-700 bg-purple-50 border border-purple-100 cursor-pointer">
                  {open.status === 'sold' ? 'Mark as available' : 'Mark as sold'}
                </button>
                <button type="button" onClick={() => remove(open)} className="flex items-center gap-1 px-3 py-2.5 rounded-xl text-xs font-bold text-rose-600 bg-rose-50 cursor-pointer">
                  <Trash2 className="w-3.5 h-3.5" /> Delete
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Sell form */}
      {selling && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-end sm:items-center justify-center p-3" onClick={() => setSelling(false)}>
          <form onSubmit={sell} className="w-full max-w-md max-h-[90vh] overflow-y-auto bg-white rounded-3xl p-4 space-y-3" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <p className="text-sm font-bold text-slate-900">Sell an item</p>
              <button type="button" onClick={() => setSelling(false)} aria-label="Close" className="text-slate-500 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>

            {photo ? (
              <img src={photo} alt="Item preview" className="w-full max-h-56 object-contain rounded-2xl bg-slate-100" />
            ) : (
              <div className="w-full h-32 rounded-2xl bg-slate-100 flex items-center justify-center text-xs text-slate-500">Add a photo of the item</div>
            )}
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => cameraRef.current?.click()} className="flex items-center justify-center gap-1.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"><Camera className="w-3.5 h-3.5" /> Camera</button>
              <button type="button" onClick={() => galleryRef.current?.click()} className="flex items-center justify-center gap-1.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"><ImageIcon className="w-3.5 h-3.5" /> Gallery</button>
            </div>
            <input ref={cameraRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => { pickPhoto(e.target.files?.[0]); e.target.value = ''; }} />
            <input ref={galleryRef} type="file" accept="image/*" className="hidden" onChange={(e) => { pickPhoto(e.target.files?.[0]); e.target.value = ''; }} />

            <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} required minLength={3} maxLength={80} placeholder="What are you selling?" className="w-full text-sm p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-purple-500" />
            <div className="grid grid-cols-2 gap-2">
              <input type="number" value={price} onChange={(e) => setPrice(e.target.value)} required min={1} placeholder="Price (₱)" className="text-sm p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-purple-500" />
              <select value={condition} onChange={(e) => setCondition(e.target.value)} className="text-sm p-2.5 rounded-xl border border-slate-200 bg-white focus:outline-none">
                {CONDITIONS.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select value={sellCategory} onChange={(e) => setSellCategory(e.target.value)} className="text-sm p-2.5 rounded-xl border border-slate-200 bg-white focus:outline-none">
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <input type="text" value={location} onChange={(e) => setLocation(e.target.value)} maxLength={80} placeholder="Location" className="text-sm p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-purple-500" />
            </div>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} maxLength={1000} rows={3} placeholder="Describe the item: condition, size, what is included" className="w-full text-sm p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-purple-500" />

            {error && <p className="text-xs font-medium text-rose-600">{error}</p>}
            <button type="submit" disabled={busy} className="w-full py-2.5 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-purple-600 to-indigo-600 disabled:opacity-50 cursor-pointer">
              {busy ? 'Posting…' : 'Post item'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
