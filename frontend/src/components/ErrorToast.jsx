export default function ErrorToast({ toasts, onDismiss }) {
  if (!toasts.length) return null;
  return (
    <div className="fixed right-4 top-4 z-10 flex max-w-[min(380px,calc(100vw-32px))] flex-col gap-2">
      {toasts.map((t) => (
        <div key={t.id} className="flex items-center gap-2.5 rounded-[10px] border border-red-900 bg-[#3b1219] px-3.5 py-2.5 text-[#ffb3b7]" role="alert">
          <span>{t.message}</span>
          <button type="button" className="rounded-md px-2 py-1 text-[var(--muted)] hover:bg-[var(--panel-2)] hover:text-[var(--text)]" aria-label="Fermer le message" onClick={() => onDismiss(t.id)}>✕</button>
        </div>
      ))}
    </div>
  );
}
