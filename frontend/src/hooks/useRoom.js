import { useCallback, useEffect, useRef, useState } from 'react';
import { emitAck, normalizeVideoState, socket } from '../services/socketClient.js';
import { useSocketEvent } from './useSocket.js';

function readRoomSession() {
  const saved = window.history.state?.syncWatchRoom;
  return saved?.pseudo && window.location.pathname === `/salon/${saved.code}` ? saved : null;
}

export function useRoom() {
  const [room, setRoom] = useState(null);
  const [toasts, setToasts] = useState([]);
  const [rejoinCount, setRejoinCount] = useState(0);
  const [initialSession] = useState(readRoomSession);
  const [restoring, setRestoring] = useState(Boolean(initialSession));
  const session = useRef(initialSession);
  const restoreSocketId = useRef(null);
  const participantsCache = useRef([]);
  const messagesCache = useRef([]);

  const pushToast = useCallback((message, kind = 'error') => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((t) => [...t, { id, message, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 6000);
  }, []);
  const dismissToast = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), []);
  const reportError = useCallback((err) => pushToast(err?.message ?? 'Une erreur est survenue.'), [pushToast]);

  const enter = useCallback(({ state, resumeToken }, pseudo) => {
    session.current = { code: state.code, pseudo, name: state.name, isHost: state.isHost, resumeToken };
    const nextState = {
      ...state,
      participants: participantsCache.current.length ? participantsCache.current : state.participants,
      messages: messagesCache.current.length ? messagesCache.current : state.messages,
    };
    participantsCache.current = nextState.participants;
    messagesCache.current = nextState.messages;
    setRoom(nextState);
    setRestoring(false);
    window.history.replaceState({ syncWatchRoom: session.current }, '', `/salon/${state.code}`);
  }, []);

  // ---- actions (chacune renvoie une promesse ; l'appelant affiche l'erreur près du champ) ----
  const createRoom = useCallback(async (pseudo) => {
    participantsCache.current = [];
    messagesCache.current = [];
    const res = await emitAck('room:create', { pseudo: pseudo.trim() });
    enter(res, pseudo.trim());
  }, [enter]);

  const joinRoom = useCallback(async (code, pseudo) => {
    participantsCache.current = [];
    messagesCache.current = [];
    const res = await emitAck('room:join', { code: code.trim().toUpperCase(), pseudo: pseudo.trim() });
    enter(res, pseudo.trim());
  }, [enter]);

  const clearRoom = useCallback((path) => {
    session.current = null;
    setRoom(null);
    setRestoring(false);
    window.history.replaceState(null, '', path);
  }, []);

  const leaveRoom = useCallback(() => {
    emitAck('room:leave').catch(() => {});
    clearRoom('/');
  }, [clearRoom]);

  const act = useCallback((event, payload) => emitAck(event, payload).catch(reportError), [reportError]);
  const sendChat = useCallback((text) => act('chat:send', { text }), [act]);
  const loadVideo = useCallback((url) => act('video:load', { url }), [act]);

  // ---- événements diffusés par le serveur (§6.2) ----
  useSocketEvent('participants-update', (list) => {
    participantsCache.current = (list ?? []).map((p) => ({ id: p.idSocket, pseudo: p.pseudo }));
    setRoom((r) => r ? { ...r, participants: participantsCache.current } : r);
  });
  useSocketEvent('chat-history', (list) => {
    messagesCache.current = (list ?? []).map((m) => ({
      id: m.id,
      pseudo: m.pseudo,
      text: m.content ?? m.text ?? m.message ?? m.msg ?? '',
      time: new Date(m.timestamp ?? m.time ?? Date.now()).getTime(),
    }));
    setRoom((r) => r ? { ...r, messages: messagesCache.current } : r);
  });
  useSocketEvent('chat-message', (message) => {
    const mapped = {
      id: message.id,
      pseudo: message.pseudo,
      text: message.content ?? message.text ?? message.message ?? message.msg ?? '',
      time: new Date(message.timestamp ?? message.time ?? Date.now()).getTime(),
    };
    messagesCache.current = [...messagesCache.current.slice(-199), mapped];
    setRoom((r) => r && { ...r, messages: messagesCache.current });
  });
  useSocketEvent('video-state-update', (video) => {
    const mapped = normalizeVideoState(video);
    setRoom((r) => r && { ...r, video: mapped });
  });
  useSocketEvent('video-force-sync', (video) => {
    const mapped = normalizeVideoState(video);
    setRoom((r) => r && { ...r, video: mapped });
  });
  useSocketEvent('chat-error', ({ message }) => reportError({ message }));
  useSocketEvent('room:error', reportError);
  useSocketEvent('room:kicked', () => {
    clearRoom('/');
    pushToast("Vous avez été exclu du salon par l'hôte.");
  });

  // ---- reconnexion automatique (§7.6) : même pseudo, même code ----
  useEffect(() => {
    const onConnect = async () => {
      const saved = session.current;
      const socketId = socket.id;
      if (!saved || restoreSocketId.current === socketId) return;
      restoreSocketId.current = socketId;
      try {
        const res = await emitAck('room:join', saved);
        if (session.current !== saved || socket.id !== socketId) return;
        enter(res, saved.pseudo);
        setRejoinCount((n) => n + 1);
      } catch (err) {
        if (session.current !== saved || socket.id !== socketId) return;
        clearRoom(window.location.pathname);
        reportError(err);
      }
    };
    socket.on('connect', onConnect);
    if (socket.connected) onConnect();
    return () => socket.off('connect', onConnect);
  }, [clearRoom, enter, reportError]);

  return {
    room, restoring, isHost: !!room?.isHost, rejoinCount, toasts, dismissToast, reportError,
    createRoom, joinRoom, leaveRoom, sendChat, loadVideo,
  };
}
