import { useYouTubePlayer } from '../hooks/useYouTubePlayer.js';
import { useVideoSync } from '../hooks/useVideoSync.js';

export default function VideoPlayer({ room, isHost, connected, onError, resyncSignal }) {
  const player = useYouTubePlayer();
  const { autoplayBlocked, activate } = useVideoSync({ player, initialVideo: room.video, isHost, onError, resyncSignal });
  const hasVideo = !!room.video?.videoId;

  return (
    <section aria-label="Lecteur vidéo">
      <div className="relative aspect-video overflow-hidden rounded-xl border border-[var(--border)] bg-black">
        <div ref={player.containerRef} className="absolute inset-0 h-full w-full [&_iframe]:h-full [&_iframe]:w-full [&_iframe]:border-0" />
        {!hasVideo && (
          <div className="absolute inset-0 grid place-content-center bg-[#181818] text-center">
            <p>Aucune vidéo pour l'instant.</p>
            <p className="text-[var(--muted)]">Collez un lien YouTube ci-dessous pour démarrer.</p>
          </div>
        )}
        {autoplayBlocked && (
          <button type="button" className="absolute inset-0 w-full cursor-pointer border-0 bg-black/80 text-[1.1rem] font-bold text-white" onClick={activate}>
            Cliquez pour activer la lecture
          </button>
        )}
        <span className={`pointer-events-none absolute right-3 top-3 inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[.8rem] font-bold ${connected ? 'border-green-800 bg-green-950 text-green-300' : 'border-amber-700 bg-amber-950 text-amber-300'}`}>
          <span className="h-2 w-2 rounded-full bg-current" aria-hidden="true" />
          {connected ? 'Synchronisé' : 'Reconnexion…'}
        </span>
      </div>
    </section>
  );
}
