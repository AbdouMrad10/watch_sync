import { useEffect, useRef, useState } from 'react';
import { validateMessage } from '../utils/validators.js';

const fmtTime = (t) => new Date(t).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

export default function ChatPanel({ messages, mePseudo, onSend }) {
  const [text, setText] = useState('');
  const messagesRef = useRef(null);
  useEffect(() => {
    const list = messagesRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [messages.length]);

  const submit = (e) => {
    e.preventDefault();
    if (validateMessage(text)) return;
    onSend(text.trim());
    setText('');
  };

  return (
    <section className="flex h-[420px] flex-col rounded-xl border border-[var(--border)] bg-[var(--panel)] p-4 max-[900px]:h-[340px]" aria-labelledby="chat-title">
      <h2 className="mb-2.5" id="chat-title">Chat</h2>
      <ul ref={messagesRef} className="mb-2.5 h-0 min-h-0 flex flex-1 flex-col gap-2 overflow-y-scroll" aria-live="polite" style={{ scrollbarWidth: 'thin' }}>
        {messages.map((m) => m.system ? (
          // Le texte est toujours affiché comme texte (jamais en HTML) : protection XSS, NF06.
          <li key={m.id} className="text-center text-[.8rem] text-[#777]">{m.text}</li>
        ) : (
          <li key={m.id} className={`flex max-w-[85%] shrink-0 flex-col self-start break-words rounded-[10px] px-2.5 py-1.5 ${m.pseudo === mePseudo ? 'self-end bg-[var(--accent)]' : 'bg-[var(--panel-2)]'}`}>
            <span className={`text-[.72rem] font-bold ${m.pseudo === mePseudo ? 'text-[#ffd6d8]' : 'text-[var(--muted)]'}`}>{m.pseudo} · {fmtTime(m.time)}</span>
            <span>{m.text}</span>
          </li>
        ))}
      </ul>
      <form className="flex gap-2" onSubmit={submit}>
        <label className="sr-only" htmlFor="chat-input">Message</label>
        <input className="min-w-0 flex-1 rounded-lg border border-[var(--border)] bg-[var(--field)] px-3 py-2.5 text-[var(--text)]" id="chat-input" type="text" maxLength={300} autoComplete="off" placeholder="Écrire un message" value={text} onChange={(e) => setText(e.target.value)} />
        <button type="submit" className="rounded-lg border border-[var(--accent)] bg-[var(--accent)] px-4 py-2.5 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50" disabled={!!validateMessage(text)}>Envoyer</button>
      </form>
    </section>
  );
}
