export default function PlaylistPanel({ playlist, onRemove, onReorder }) {
  const { items, currentIndex } = playlist;
  return (
    <section className="rounded-xl border border-[var(--border)] bg-[var(--panel)] p-4" aria-labelledby="playlist-title">
      <h2 className="mb-2.5" id="playlist-title">Playlist ({items.length})</h2>
      {items.length === 0 ? (
        <p className="text-[var(--muted)]">La playlist est vide. Ajoutez un lien YouTube pour préparer la suite.</p>
      ) : (
        <ol className="flex list-none flex-col gap-1.5 p-0">
          {items.map((item, i) => (
            <li key={item.id} className={`flex items-center gap-2.5 rounded-lg px-3 py-2 ${i === currentIndex ? 'bg-[#3a1114] ring-1 ring-[var(--accent)]' : 'bg-[var(--panel-2)]'}`}>
              <span className="min-w-0 flex-1 overflow-hidden text-ellipsis whitespace-nowrap">{item.title || item.videoId}</span>
              {i === currentIndex && <span className="rounded-full bg-[var(--accent)] px-2 py-0.5 text-[.72rem] font-bold text-white">En cours</span>}
              <span className="text-[.8rem] text-[var(--muted)]">{item.addedBy}</span>
              <span className="flex">
                <button type="button" className="rounded-md px-2 py-1 text-[var(--muted)] hover:bg-[var(--panel)] hover:text-[var(--text)] disabled:cursor-default disabled:opacity-30" aria-label={`Monter ${item.title || item.videoId}`} disabled={i === 0} onClick={() => onReorder(item.id, i - 1)}>↑</button>
                <button type="button" className="rounded-md px-2 py-1 text-[var(--muted)] hover:bg-[var(--panel)] hover:text-[var(--text)] disabled:cursor-default disabled:opacity-30" aria-label={`Descendre ${item.title || item.videoId}`} disabled={i === items.length - 1} onClick={() => onReorder(item.id, i + 1)}>↓</button>
                <button type="button" className="rounded-md px-2 py-1 text-[var(--muted)] hover:bg-[var(--panel)] hover:text-red-500" aria-label={`Retirer ${item.title || item.videoId}`} onClick={() => onRemove(item.id)}>✕</button>
              </span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
