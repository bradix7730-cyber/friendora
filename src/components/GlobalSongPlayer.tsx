import React, { useEffect, useRef, useState } from 'react';
import { Music, ChevronDown, ChevronUp, Play } from 'lucide-react';
import { parseSongUrl } from '../utils/songEmbed';
import { api } from '../utils/api';

interface GlobalSongPlayerProps {
  song?: string;
  userName: string;
  // true while the profile screen is open: starts the uploaded song automatically
  autoplayWhen?: boolean;
}

// Mounted once for the whole app, so the song keeps playing while you switch screens.
// Collapsing only hides it with CSS. It is never removed, so the audio does not stop.
// Two kinds of song: a file uploaded from the phone (plays here), or a Spotify or YouTube link (plays in its own frame).
export const GlobalSongPlayer: React.FC<GlobalSongPlayerProps> = ({ song, userName, autoplayWhen = false }) => {
  const [collapsed, setCollapsed] = useState(true);
  const [fileSong, setFileSong] = useState<string | null>(null);
  const [linkSong, setLinkSong] = useState<string | null>(null);
  const [needsTap, setNeedsTap] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);

  // Loads the uploaded song, and reloads it when the user uploads or removes one
  const loadFile = async () => {
    try {
      const me = await api<{ user: { songFileId: string | null; profileSong?: string | null } }>('GET', '/api/me');
      setLinkSong(me.user.profileSong ?? '');
      if (!me.user.songFileId) {
        setFileSong(null);
        return;
      }
      const data = await api<{ image: string }>('GET', `/api/photos/${me.user.songFileId}`);
      setFileSong(data.image);
    } catch {
      setFileSong(null);
    }
  };

  useEffect(() => {
    loadFile();
    window.addEventListener('fz-song-changed', loadFile);
    return () => window.removeEventListener('fz-song-changed', loadFile);
  }, []);

  // Starts the uploaded song when the profile opens. Phones may block this, so a Play button appears.
  useEffect(() => {
    if (!autoplayWhen || !fileSong || !audioRef.current) return;
    audioRef.current.play().then(() => setNeedsTap(false)).catch(() => setNeedsTap(true));
  }, [autoplayWhen, fileSong]);

  const playNow = () => {
    audioRef.current?.play().then(() => setNeedsTap(false)).catch(() => undefined);
  };

  const currentLink = linkSong !== null ? linkSong : song;
  const embed = !fileSong && currentLink ? parseSongUrl(currentLink) : null;
  if (!fileSong && !embed) return null;

  const height = embed ? (embed.provider === 'youtube' ? 120 : embed.embedUrl.includes('/track/') ? 80 : 152) : 0;

  return (
    <div className="relative mx-3 mt-2 md:fixed md:bottom-3 md:right-4 md:left-auto md:mx-0 md:mt-0 md:w-96 z-40 rounded-2xl bg-white shadow-lg border border-slate-200 overflow-hidden">
      <div className="flex items-center justify-between px-3 py-2 border-b border-slate-100">
        <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
          <Music className="w-3.5 h-3.5 text-purple-600" />
          {`${userName}'s profile song`}
        </span>
        <div className="flex items-center gap-2">
          {fileSong && needsTap && (
            <button type="button" onClick={playNow} className="flex items-center gap-1 text-[11px] font-bold text-white bg-purple-600 px-2 py-1 rounded-lg cursor-pointer">
              <Play className="w-3 h-3" /> Play
            </button>
          )}
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Show player' : 'Hide player'}
            className="text-slate-500 p-1 cursor-pointer"
          >
            {collapsed ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>
      </div>
      <div className={collapsed ? 'hidden' : ''}>
        {fileSong ? (
          <audio ref={audioRef} src={fileSong} controls loop preload="auto" className="w-full p-2" />
        ) : embed ? (
          <iframe
            key={embed.embedUrl}
            src={embed.embedUrl}
            width="100%"
            height={height}
            title={`${userName} profile song`}
            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
            style={{ border: 0 }}
          />
        ) : null}
      </div>
    </div>
  );
};
