import { useState } from 'react';
import { validateCode, validatePseudo, validateRoomName } from '../utils/validators.js';

// Un lien /salon/AB23CD pré-remplit le code du salon.
const codeFromUrl = () => (window.location.pathname.match(/^\/salon\/([A-Za-z0-9]{6})$/)?.[1] ?? '').toUpperCase();

export default function HomePage({ rm, connected }) {
  const [pseudo, setPseudo] = useState('');
  const [roomName, setRoomName] = useState('');
  const [code, setCode] = useState(codeFromUrl());
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const run = async (fields, action) => {
    const found = {};
    for (const [k, msg] of Object.entries(fields)) if (msg) found[k] = msg;
    setErrors(found);
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      await action();
    } catch (err) {
      // Les erreurs du serveur s'affichent près du champ concerné (§6.3).
      const field = { PSEUDO_TAKEN: 'pseudo', PSEUDO_INVALID: 'pseudo', ROOM_NAME_INVALID: 'roomName', ROOM_NOT_FOUND: 'code' }[err.code] ?? 'form';
      setErrors({ [field]: err.message });
    } finally {
      setBusy(false);
    }
  };

  const create = (e) => { e.preventDefault(); run({ pseudo: validatePseudo(pseudo), roomName: validateRoomName(roomName) }, () => rm.createRoom(pseudo, roomName)); };
  const join = (e) => { e.preventDefault(); run({ pseudo: validatePseudo(pseudo), code: validateCode(code) }, () => rm.joinRoom(code, pseudo)); };

  return (
    <main className="flex min-h-screen flex-col items-center px-4 pb-8 pt-14">
      <div className="flex items-center gap-3">
        <span className="relative inline-flex h-[52px] w-[52px] items-center justify-center rounded-[14px] bg-[var(--accent)] after:ml-1 after:border-y-[12px] after:border-l-[18px] after:border-y-transparent after:border-l-white after:content-['']" aria-hidden="true" />
        <h1 className="text-[2rem] font-bold">synch-watch</h1>
      </div>
      <p className="mb-7 mt-3.5 text-[1.1rem] text-[var(--muted)]">Regardez des vidéos ensemble, en temps réel.</p>

      <div className="w-full max-w-[480px] rounded-2xl border border-[var(--border)] bg-[var(--panel)] px-8 pb-8 pt-7">
        <label className="mb-1.5 mt-0 block text-xs font-bold text-[var(--muted)]" htmlFor="pseudo">Pseudo</label>
        <input className="w-full rounded-lg border border-[var(--border)] bg-[var(--field)] px-3 py-2.5 text-[var(--text)]" id="pseudo" value={pseudo} onChange={(e) => setPseudo(e.target.value)} placeholder="Ex. : Alice" autoComplete="nickname" aria-invalid={!!errors.pseudo} />
        {errors.pseudo ? <p className="mt-1.5 text-[.85rem] text-[#ff8a8f]" role="alert">{errors.pseudo}</p> : <p className="mt-1.5 text-[.8rem] text-[#777]">2 à 20 caractères</p>}

        <form onSubmit={create}>
          <label className="mb-1.5 mt-3.5 block text-xs font-bold text-[var(--muted)]" htmlFor="roomName">Nom du salon</label>
          <input className="w-full rounded-lg border border-[var(--border)] bg-[var(--field)] px-3 py-2.5 text-[var(--text)]" id="roomName" value={roomName} onChange={(e) => setRoomName(e.target.value)} placeholder="Soirée ciné" maxLength={40} aria-invalid={!!errors.roomName} />
          {errors.roomName && <p className="mt-1.5 text-[.85rem] text-[#ff8a8f]" role="alert">{errors.roomName}</p>}
          <button type="submit" className="mt-3.5 w-full rounded-lg border border-[var(--accent)] bg-[var(--accent)] p-3 font-semibold text-white hover:bg-[var(--accent-2)] disabled:cursor-not-allowed disabled:opacity-50" disabled={busy || !connected}>Créer un salon</button>
        </form>

        <div className="my-5 flex items-center gap-3 text-[var(--muted)] before:h-px before:flex-1 before:bg-[var(--border)] before:content-[''] after:h-px after:flex-1 after:bg-[var(--border)] after:content-['']"><span>ou</span></div>

        <form onSubmit={join}>
          <label className="mb-1.5 mt-3.5 block text-xs font-bold text-[var(--muted)]" htmlFor="code">Code du salon</label>
          <div className="flex gap-2.5">
            <input className="min-w-0 flex-1 rounded-lg border border-[var(--border)] bg-[var(--field)] px-3 py-2.5 text-[var(--text)]" id="code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="AB23CD" maxLength={6} aria-invalid={!!errors.code} />
            <button type="submit" className="rounded-lg border border-[var(--border)] bg-[var(--panel-2)] px-4 py-2.5 font-semibold hover:border-[var(--accent-2)] disabled:cursor-not-allowed disabled:opacity-50" disabled={busy || !connected}>Rejoindre</button>
          </div>
          {errors.code && <p className="mt-1.5 text-[.85rem] text-[#ff8a8f]" role="alert">{errors.code}</p>}
        </form>
        {errors.form && <p className="mt-1.5 text-[.85rem] text-[#ff8a8f]" role="alert">{errors.form}</p>}
        {!connected && <p className="mt-2 text-[.85rem] text-[#ff8a8f]" role="status">Connexion au serveur en cours…</p>}
      </div>
    </main>
  );
}
