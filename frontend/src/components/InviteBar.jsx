import { useState } from 'react';

export default function InviteBar({ code }) {
  const [copied, setCopied] = useState(false);
  const link = `${window.location.origin}/salon/${code}`;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt('Copiez ce lien pour inviter :', link);
    }
  };
  return (
    <div className="flex items-center gap-2.5">
      <span className="rounded-full border border-[var(--border)] bg-[var(--field)] px-3 py-1 text-[.85rem] text-[var(--accent-2)]">Code : <strong>{code}</strong></span>
      <button type="button" className="rounded-lg border border-[var(--border)] bg-[var(--panel-2)] px-4 py-2.5 font-semibold hover:border-[var(--accent-2)]" onClick={copy}>{copied ? 'Lien copié' : 'Copier le lien'}</button>
    </div>
  );
}
