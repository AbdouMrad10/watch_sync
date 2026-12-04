import VideoPlayer from '../components/VideoPlayer.jsx';
import LoadVideoBar from '../components/LoadVideoBar.jsx';
import PlaylistPanel from '../components/PlaylistPanel.jsx';
import ParticipantList from '../components/ParticipantList.jsx';
import ChatPanel from '../components/ChatPanel.jsx';
import InviteBar from '../components/InviteBar.jsx';

export default function RoomPage({ rm, connected }) {
  const { room, isHost } = rm;
  return (
    <div className="mx-auto min-h-screen max-w-[1400px] px-4 pb-6 pt-3">
      <header className="flex flex-wrap items-center gap-3.5 rounded-[10px] border border-[var(--border)] bg-[var(--panel)] px-3.5 py-2.5">
        <div className="flex items-center gap-2 font-bold"><span className="relative inline-flex h-[34px] w-[34px] items-center justify-center rounded-[10px] bg-[var(--accent)] after:ml-0.5 after:border-y-[8px] after:border-l-[12px] after:border-y-transparent after:border-l-white after:content-['']" aria-hidden="true" /><span>synch-watch</span></div>
        <h1 className="min-w-[120px] flex-1 text-[1.1rem] font-semibold">{room.name}</h1>
        <InviteBar code={room.code} />
        <span className="text-[.9rem] text-[var(--muted)]">{room.you.pseudo}{isHost ? ' (hôte)' : ''}</span>
        <button type="button" className="rounded-lg border border-[var(--border)] bg-[var(--panel-2)] px-4 py-2.5 font-semibold hover:border-[var(--accent-2)]" onClick={rm.leaveRoom}>Quitter</button>
      </header>
      <main className="mt-3.5 grid grid-cols-1 items-start gap-3.5 min-[901px]:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex min-w-0 flex-col gap-3.5">
          <VideoPlayer room={room} isHost={isHost} connected={connected} onError={rm.reportError} resyncSignal={rm.rejoinCount} />
          <LoadVideoBar onLaunch={rm.loadVideo} onAdd={rm.addToPlaylist} />
          <PlaylistPanel playlist={room.playlist} onRemove={rm.removeFromPlaylist} onReorder={rm.reorderPlaylist} />
        </div>
        <aside className="flex min-w-0 flex-col gap-3.5">
          <ParticipantList participants={room.participants} meId={room.you.id} isHost={isHost} controlMode={room.controlMode} onKick={rm.kick} onModeChange={rm.setControlMode} />
          <ChatPanel messages={room.messages} mePseudo={room.you.pseudo} onSend={rm.sendChat} />
        </aside>
      </main>
    </div>
  );
}
