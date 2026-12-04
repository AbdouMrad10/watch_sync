import { useState } from 'react';
import { extractVideoId } from '../utils/youtubeUrl.js';

export default function LoadVideoBar({ onLaunch, onAdd }) {
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');
  const valid = !!extractVideoId(url);

  const run = (fn) => (e) => {
    e.preventDefault();
    if (!valid) { setError("Ce lien n'est pas une vidéo YouTube valide."); return; }
    setError('');
    fn(url.trim());
    setUrl('');
  };

  return (
    <form className="flex flex-wrap gap-2.5" onSubmit={run(onLaunch)}>
      <label className="sr-only" htmlFor="video-url">Lien YouTube</label>
      <input className="min-w-[200px] flex-1 rounded-lg border border-[var(--border)] bg-[var(--field)] px-3 py-2.5 text-[var(--text)]" id="video-url" type="url" inputMode="url" placeholder="Collez un lien YouTube" value={url}
        onChange={(e) => { setUrl(e.target.value); setError(''); }} aria-invalid={!!error} aria-describedby={error ? 'video-url-err' : undefined} />
      <button type="submit" className="rounded-lg border border-[var(--accent)] bg-[var(--accent)] px-4 py-2.5 font-semibold text-white hover:bg-[var(--accent-2)] disabled:cursor-not-allowed disabled:opacity-50" disabled={!url.trim()}>Lancer</button>
      <button type="button" className="rounded-lg border border-[var(--border)] bg-[var(--panel-2)] px-4 py-2.5 font-semibold hover:border-[var(--accent-2)] disabled:cursor-not-allowed disabled:opacity-50" disabled={!url.trim()} onClick={run(onAdd)}>Ajouter à la playlist</button>
      {error && <p id="video-url-err" className="basis-full text-[.85rem] text-[#ff8a8f]" role="alert">{error}</p>}
    </form>
  );
}
