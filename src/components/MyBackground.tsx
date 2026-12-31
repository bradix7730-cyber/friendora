import React, { useEffect, useState } from 'react';
import { api } from '../utils/api';

// Shows the user's own background behind the app. It only appears when the "My background" theme is on.
export const MyBackground: React.FC = () => {
  const [data, setData] = useState<string | null>(null);

  const load = async () => {
    try {
      const me = await api<{ user: { backgroundId: string | null } }>('GET', '/api/me');
      if (!me.user.backgroundId) {
        setData(null);
        return;
      }
      const photo = await api<{ image: string }>('GET', `/api/photos/${me.user.backgroundId}`);
      setData(photo.image);
    } catch {
      setData(null);
    }
  };

  useEffect(() => {
    load();
    window.addEventListener('fz-bg-changed', load);
    return () => window.removeEventListener('fz-bg-changed', load);
  }, []);

  if (!data) return null;
  const isVideo = data.startsWith('data:video/');

  return (
    <div className="fz-bg-layer fixed inset-0 -z-10 pointer-events-none overflow-hidden" aria-hidden="true">
      {isVideo ? (
        <video src={data} autoPlay muted loop playsInline className="w-full h-full object-cover" />
      ) : (
        <div className="w-full h-full bg-cover bg-center" style={{ backgroundImage: `url(${data})` }} />
      )}
    </div>
  );
};
