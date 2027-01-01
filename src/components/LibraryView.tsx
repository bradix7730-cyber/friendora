import React, { useEffect, useState } from 'react';
import { Library, Plus, X, FileText, Image as ImageIcon, Trash2, ExternalLink, BookOpen, Search, Sparkles } from 'lucide-react';
import { api, errorMessage } from '../utils/api';

const CATEGORY_STYLE: Record<string, string> = {
  Math: 'from-sky-500 to-blue-600',
  English: 'from-emerald-500 to-teal-600',
  Science: 'from-lime-500 to-green-600',
  History: 'from-amber-500 to-orange-600',
  Filipino: 'from-rose-500 to-pink-600',
  Computer: 'from-violet-500 to-purple-600',
  Other: 'from-slate-500 to-slate-700',
};

interface Item {
  id: string;
  title: string;
  category: string;
  level: string;
  description: string;
  body?: string;
  seed?: boolean;
  fileName: string;
  fileType: string;
  photoId: string | null;
  uploader: { id: string; name: string; avatar: string } | null;
  mine: boolean;
  createdAt: string;
}

// Opens an uploaded file in a new tab. The file is loaded first, then turned into a link the browser can open.
const openFile = async (photoId: string) => {
  const data = await api<{ image: string }>('GET', `/api/photos/${photoId}`);
  const blob = await (await fetch(data.image)).blob();
  window.open(URL.createObjectURL(blob), '_blank');
};

export const LibraryView: React.FC = () => {
  const [categories, setCategories] = useState<string[]>([]);
  const [levels, setLevels] = useState<string[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [active, setActive] = useState('');
  const [level, setLevel] = useState('');
  const [adding, setAdding] = useState(false);
  const [reading, setReading] = useState<Item | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Math');
  const [newLevel, setNewLevel] = useState('College');
  const [description, setDescription] = useState('');
  const [file, setFile] = useState<{ name: string; data: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Item[] | null>(null);
  const [aiAnswer, setAiAnswer] = useState<string | null>(null);
  const [aiBusy, setAiBusy] = useState(false);

  const runSearch = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const q = query.trim();
    setAiAnswer(null);
    if (!q) {
      setSearchResults(null);
      return;
    }
    try {
      const d = await api<{ results: Item[] }>('GET', `/api/library/search?q=${encodeURIComponent(q)}`);
      setSearchResults(d.results);
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const askAi = async () => {
    const q = query.trim();
    if (!q) return;
    setAiBusy(true);
    setError(null);
    try {
      const d = await api<{ answer: string }>('POST', '/api/ai/library-search', { query: q });
      setAiAnswer(d.answer);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setAiBusy(false);
    }
  };

  const clearSearch = () => {
    setQuery('');
    setSearchResults(null);
    setAiAnswer(null);
  };

  const load = () => {
    const params = new URLSearchParams();
    if (active) params.set('category', active);
    if (level) params.set('level', level);
    const q = params.toString() ? `?${params.toString()}` : '';
    api<{ categories: string[]; levels: string[]; items: Item[] }>('GET', `/api/library${q}`)
      .then((d) => {
        setCategories(d.categories);
        setLevels(d.levels);
        setItems(d.items);
      })
      .catch((err) => setError(errorMessage(err)));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, level]);

  const pickFile = (f: File | undefined) => {
    if (!f) return;
    setError(null);
    if (f.size > 5_000_000) {
      setError('The file is too large. Keep it under about 5 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setFile({ name: f.name, data: String(reader.result) });
    reader.onerror = () => setError('Could not read the file.');
    reader.readAsDataURL(f);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setError('Choose a PDF or image file.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await api('POST', '/api/library', {
        title: title.trim(),
        category,
        level: newLevel,
        description: description.trim(),
        fileName: file.name,
        file: file.data,
      });
      setTitle('');
      setDescription('');
      setFile(null);
      setAdding(false);
      load();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id: string) => {
    try {
      await api('POST', '/api/library/delete', { itemId: id });
      load();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const open = (it: Item) => {
    if (it.body) {
      setReading(it);
      return;
    }
    if (it.photoId) openFile(it.photoId).catch((err) => setError(errorMessage(err)));
  };

  const card = (it: Item) => (
    <div key={it.id} className="rounded-2xl border border-slate-200 p-3 bg-white">
      <div className="flex items-start justify-between gap-2">
        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 flex items-center gap-1">
          {it.seed ? <BookOpen className="w-3 h-3" /> : it.fileType.startsWith('image') ? <ImageIcon className="w-3 h-3" /> : <FileText className="w-3 h-3" />}
          {it.seed ? 'NOTE' : it.fileType.startsWith('image') ? 'IMAGE' : 'PDF'}
        </span>
        <span className="text-[10px] font-semibold text-purple-700">{it.level}</span>
      </div>
      <p className="text-sm font-bold text-slate-900 mt-2">{it.title}</p>
      {it.description && <p className="text-xs text-slate-600 mt-1">{it.description}</p>}
      <p className="text-[11px] text-slate-500 mt-2">By {it.mine ? 'you' : it.uploader?.name ?? 'a member'}</p>
      <div className="flex gap-2 mt-3">
        <button type="button" onClick={() => open(it)} className="flex-1 flex items-center justify-center gap-1 py-2 rounded-xl text-xs font-bold text-purple-700 bg-purple-50 border border-purple-100 cursor-pointer">
          {it.body ? <BookOpen className="w-3.5 h-3.5" /> : <ExternalLink className="w-3.5 h-3.5" />} {it.body ? 'Read' : 'Open'}
        </button>
        {it.mine && !it.seed && (
          <button type="button" onClick={() => remove(it.id)} aria-label="Delete" className="px-3 rounded-xl text-rose-600 bg-rose-50 cursor-pointer">
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );

  // Groups the items by subject when showing all of them
  const groups = active
    ? [{ name: active, list: items }]
    : categories.map((c) => ({ name: c, list: items.filter((i) => i.category === c) })).filter((g) => g.list.length > 0);

  return (
    <div className="bg-white rounded-3xl p-5 shadow-xs border border-slate-200/80 mb-6">
      <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
        <div className="min-w-0">
          <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
            <Library className="w-5 h-5 text-purple-600" /> Library
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">Notes and reviewers for Elementary, High School, and College, sorted by subject.</p>
        </div>
        <button type="button" onClick={() => setAdding((v) => !v)} className="shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-purple-600 to-indigo-600 cursor-pointer">
          {adding ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />} {adding ? 'Close' : 'Add material'}
        </button>
      </div>

      <form onSubmit={runSearch} className="mt-3">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search a book or topic, e.g. Rizal, photosynthesis"
            className="w-full text-xs pl-8 pr-16 py-2.5 bg-slate-50 rounded-full border border-slate-200 focus:outline-none focus:border-purple-500"
          />
          {query && (
            <button type="button" onClick={clearSearch} aria-label="Clear search" className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 cursor-pointer">
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
        {query.trim() && (
          <div className="flex gap-2 mt-2">
            <button type="submit" className="flex-1 py-2 rounded-xl text-xs font-bold text-purple-700 bg-purple-50 border border-purple-100 cursor-pointer">
              Search Library
            </button>
            <button type="button" onClick={askAi} disabled={aiBusy} className="flex-1 flex items-center justify-center gap-1 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-purple-600 to-indigo-600 disabled:opacity-50 cursor-pointer">
              <Sparkles className="w-3.5 h-3.5" /> {aiBusy ? 'Thinking…' : 'Ask AI'}
            </button>
          </div>
        )}
      </form>

      {aiAnswer && (
        <div className="mt-3 p-3 rounded-2xl bg-indigo-50 border border-indigo-100">
          <p className="text-[11px] font-bold text-indigo-700 mb-1 flex items-center gap-1"><Sparkles className="w-3 h-3" /> AI suggestion</p>
          <p className="text-xs text-slate-800 whitespace-pre-wrap leading-relaxed">{aiAnswer}</p>
        </div>
      )}

      {searchResults !== null && (
        <div className="mt-3">
          <p className="text-xs font-bold text-slate-900 mb-2">{searchResults.length} result{searchResults.length === 1 ? '' : 's'} for “{query.trim()}”</p>
          {searchResults.length === 0 ? (
            <p className="text-xs text-slate-500 bg-slate-50 rounded-xl p-3">
              Nothing in the library matches that yet. Try another word, or press Ask AI for a suggestion.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">{searchResults.map(card)}</div>
          )}
        </div>
      )}

      <div className="flex gap-2 overflow-x-auto pt-3">
        {['', ...levels].map((l) => (
          <button
            key={l || 'all-levels'}
            type="button"
            onClick={() => setLevel(l)}
            className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap border cursor-pointer ${
              level === l ? 'bg-indigo-600 border-indigo-600 text-white' : 'bg-white border-slate-200 text-slate-700'
            }`}
          >
            {l || 'All levels'}
          </button>
        ))}
      </div>

      <div className="flex gap-2 overflow-x-auto py-3">
        {['', ...categories].map((c) => (
          <button
            key={c || 'all'}
            type="button"
            onClick={() => setActive(c)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border cursor-pointer ${
              active === c ? 'bg-purple-100 border-purple-200 text-purple-800' : 'bg-white border-slate-200 text-slate-700'
            }`}
          >
            {c && <span className={`w-2.5 h-2.5 rounded-full bg-gradient-to-br ${CATEGORY_STYLE[c] ?? CATEGORY_STYLE.Other}`} />}
            {c || 'All subjects'}
          </button>
        ))}
      </div>

      {adding && (
        <form onSubmit={save} className="mb-4 p-4 rounded-2xl border border-purple-200 bg-purple-50/40 space-y-2">
          <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} required minLength={3} maxLength={100} placeholder="Title, e.g. Calculus Reviewer Chapter 1" className="w-full text-sm p-2.5 rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-purple-500" />
          <div className="grid grid-cols-3 gap-2">
            <select value={category} onChange={(e) => setCategory(e.target.value)} className="text-sm p-2.5 rounded-xl border border-slate-200 bg-white focus:outline-none">
              {categories.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <select value={newLevel} onChange={(e) => setNewLevel(e.target.value)} className="text-sm p-2.5 rounded-xl border border-slate-200 bg-white focus:outline-none">
              {levels.map((l) => <option key={l} value={l}>{l}</option>)}
            </select>
            <label className="text-xs p-2.5 rounded-xl border border-slate-200 bg-white cursor-pointer truncate">
              {file ? file.name : 'Choose file'}
              <input type="file" accept="application/pdf,image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => { pickFile(e.target.files?.[0]); e.target.value = ''; }} />
            </label>
          </div>
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} maxLength={500} rows={2} placeholder="What is inside? (optional)" className="w-full text-sm p-2.5 rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-purple-500" />
          <button type="submit" disabled={busy} className="w-full py-2.5 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-purple-600 to-indigo-600 disabled:opacity-50 cursor-pointer">
            {busy ? 'Uploading…' : 'Save to library'}
          </button>
        </form>
      )}

      {error && <p className="text-xs font-medium text-rose-600 mb-2">{error}</p>}

      {groups.length === 0 ? (
        <p className="text-xs text-slate-500 text-center py-12">No materials for this choice yet. Try another level or subject.</p>
      ) : (
        groups.map((g) => (
          <div key={g.name} className="mb-5">
            <div className="flex items-center gap-2 mb-2">
              <span className={`w-7 h-7 rounded-lg bg-gradient-to-br ${CATEGORY_STYLE[g.name] ?? CATEGORY_STYLE.Other} flex items-center justify-center text-white text-xs font-bold`}>
                {g.name.charAt(0)}
              </span>
              <p className="text-sm font-bold text-slate-900">{g.name}</p>
              <span className="text-[11px] text-slate-500">{g.list.length} item{g.list.length === 1 ? '' : 's'}</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">{g.list.map(card)}</div>
          </div>
        ))
      )}

      {reading && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-end sm:items-center justify-center p-3" onClick={() => setReading(null)}>
          <div className="w-full max-w-lg max-h-[85vh] overflow-y-auto bg-white rounded-3xl p-5 space-y-3" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold text-purple-700">{reading.level} • {reading.category}</p>
                <p className="text-base font-extrabold text-slate-900">{reading.title}</p>
              </div>
              <button type="button" onClick={() => setReading(null)} aria-label="Close" className="text-slate-500 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <p className="text-sm text-slate-800 leading-relaxed whitespace-pre-wrap">{reading.body}</p>
            <p className="text-[10px] text-slate-500">Starter note from Friendora Library. Check with your teacher before using it in class.</p>
          </div>
        </div>
      )}
    </div>
  );
};
