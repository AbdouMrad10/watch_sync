export default function ParticipantList({ participants, meId }) {
  return (
    <section className="rounded-xl border border-[var(--border)] bg-[var(--panel)] p-4" aria-labelledby="participants-title">
      <h2 className="mb-2.5" id="participants-title">Participants ({participants.length})</h2>
      <ul className="flex flex-col gap-2">
        {participants.map((participant) => (
          <li key={participant.id} className="flex items-center gap-2.5">
            <span className="grid h-[26px] w-[26px] place-content-center rounded-full bg-[var(--accent)] text-[.8rem] font-bold" aria-hidden="true">
              {participant.pseudo.slice(0, 1).toUpperCase()}
            </span>
            <span>{participant.pseudo}{participant.id === meId ? ' (vous)' : ''}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
