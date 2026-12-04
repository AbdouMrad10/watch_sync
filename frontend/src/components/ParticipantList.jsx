export default function ParticipantList({ participants, meId, isHost, controlMode, onKick, onModeChange }) {
  return (
    <section className="rounded-xl border border-[var(--border)] bg-[var(--panel)] p-4" aria-labelledby="participants-title">
      <h2 className="mb-2.5" id="participants-title">Participants ({participants.length})</h2>
      <ul className="mb-3 flex flex-col gap-2">
        {participants.map((p) => (
          <li key={p.id} className="flex items-center gap-2.5">
            <span className="grid h-[26px] w-[26px] place-content-center rounded-full bg-[var(--accent)] text-[.8rem] font-bold" aria-hidden="true">{p.pseudo.slice(0, 1).toUpperCase()}</span>
            <span className="flex-1">{p.pseudo}{p.id === meId ? ' (vous)' : ''}</span>
            {p.isHost && <span className="rounded-full bg-amber-950 px-2 py-0.5 text-[.72rem] font-bold text-amber-200 ring-1 ring-amber-700">hôte</span>}
            {isHost && p.id !== meId && (
              <button type="button" className="rounded-md px-2 py-1 text-[var(--muted)] hover:bg-[var(--panel-2)] hover:text-red-500" aria-label={`Exclure ${p.pseudo}`} onClick={() => onKick(p.id)}>✕</button>
            )}
          </li>
        ))}
      </ul>
      <div className="flex flex-col gap-1.5 text-[.8rem]">
        <span id="mode-label" className="text-[var(--muted)]">Contrôle de la lecture</span>
        <div className="inline-flex self-start rounded-full border border-[var(--border)] bg-[var(--panel-2)] p-0.5" role="group" aria-labelledby="mode-label">
          <button className="rounded-full px-3.5 py-1 font-semibold text-[var(--muted)] aria-pressed:bg-[var(--accent)] aria-pressed:text-white disabled:cursor-default" type="button" aria-pressed={controlMode === 'all'} disabled={!isHost} onClick={() => onModeChange('all')}>Tous</button>
          <button className="rounded-full px-3.5 py-1 font-semibold text-[var(--muted)] aria-pressed:bg-[var(--accent)] aria-pressed:text-white disabled:cursor-default" type="button" aria-pressed={controlMode === 'host'} disabled={!isHost} onClick={() => onModeChange('host')}>Hôte seul</button>
        </div>
      </div>
    </section>
  );
}
