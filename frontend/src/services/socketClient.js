import { io } from 'socket.io-client';

// Vite redirige Socket.IO vers le serveur de l'équipe (port 3001).
export const socket = io(import.meta.env.VITE_SERVER_URL || undefined, {
  autoConnect: false,
  reconnection: true,
});

const ACK_TIMEOUT_MS = 5000;
let roomContext = null;
let videoVersion = 0;
let latestVideo = null;

function makeError(message, code = 'SERVER_ERROR') {
  return { code, message: typeof message === 'string' ? message : 'Une erreur est survenue.' };
}

function backendAck(event, payload = {}) {
  return new Promise((resolve, reject) => {
    socket.timeout(ACK_TIMEOUT_MS).emit(event, payload, (timeout, response) => {
      if (timeout) return reject(makeError('Le serveur ne répond pas. Vérifiez votre connexion.', 'TIMEOUT'));
      if (!response || response.ok === false) {
        return reject(makeError(response?.error ?? response?.message ?? 'Le serveur a refusé la demande.'));
      }
      resolve(response);
    });
  });
}

export function normalizeVideoState(state = {}) {
  const now = Date.now();
  const video = {
    videoId: state.videoId ?? null,
    status: state.action === 'load' || state.isPlaying || state.status === 'playing' ? 'playing' : 'paused',
    position: Number(state.currentTime ?? state.position ?? 0),
    referenceTime: now,
    serverTime: now,
    version: ++videoVersion,
  };
  latestVideo = video;
  return video;
}

socket.on('video-state-update', normalizeVideoState);
socket.on('video-force-sync', normalizeVideoState);

function makeRoomState({ code, roomId, pseudo, name, videoState, isHost = false, messages = [] }) {
  return {
    code,
    roomId,
    name: name || `Salon ${code}`,
    controlMode: 'all',
    hostId: isHost ? socket.id : null,
    isHost,
    you: { id: socket.id, pseudo },
    video: normalizeVideoState(videoState),
    participants: [{ id: socket.id, pseudo }],
    playlist: { items: [], currentIndex: null },
    messages: messages.map((message) => ({
      id: message.id,
      pseudo: message.pseudo,
      text: message.content ?? message.text ?? message.message ?? message.msg ?? '',
      time: new Date(message.timestamp ?? message.time ?? Date.now()).getTime(),
    })),
  };
}

async function enterRoom(code, pseudo, name, isHost = false, resumeToken) {
  const response = await backendAck('join-room', { code, username: pseudo, resumeToken });
  roomContext = { roomId: response.roomId, code, pseudo, name };
  const state = makeRoomState({
    code,
    roomId: response.roomId,
    pseudo,
    name,
    videoState: response.videoState,
    isHost,
  });
  return { ok: true, state, resumeToken: response.resumeToken };
}

// Adaptateur entre les noms d'événements historiques du backend et les appels du frontend.
export async function emitAck(event, payload = {}) {
  if (event === 'room:create') {
    const pseudo = String(payload.pseudo ?? '').trim();
    const created = await backendAck('create-room', { username: pseudo });
    return enterRoom(created.code, pseudo, String(payload.roomName ?? '').trim(), true);
  }

  if (event === 'room:join') {
    const code = String(payload.code ?? '').trim().toUpperCase();
    const pseudo = String(payload.pseudo ?? '').trim();
    return enterRoom(code, pseudo, payload.name || `Salon ${code}`, Boolean(payload.isHost), payload.resumeToken);
  }

  if (event === 'room:leave') {
    socket.emit('leave-room');
    roomContext = null;
    return { ok: true };
  }

  const roomId = roomContext?.roomId;
  if (event === 'video:load') {
    const response = await backendAck('video-load', { roomId, url: payload.url });
    if (response.videoState) {
      normalizeVideoState({ ...response.videoState, action: 'load', isPlaying: true });
      socket.emit('video-play', { roomId, currentTime: 0 });
    }
    return { ok: true };
  }
  if (event === 'video:play' || event === 'video:pause' || event === 'video:seek') {
    const action = { 'video:play': 'video-play', 'video:pause': 'video-pause', 'video:seek': 'video-seek' }[event];
    socket.emit(action, { roomId, currentTime: Number(payload.position ?? 0) });
    if (latestVideo) normalizeVideoState({
      ...latestVideo,
      currentTime: Number(payload.position ?? latestVideo.position),
      isPlaying: event === 'video:play' ? true : event === 'video:pause' ? false : latestVideo.status === 'playing',
    });
    return { ok: true };
  }
  if (event === 'sync:request') {
    return { ok: true, state: latestVideo ?? normalizeVideoState({}), serverTime: Date.now() };
  }
  if (event === 'sync:ping') {
    socket.emit('video-sync-check', {
      roomId,
      clientTime: Number(payload.clientTime ?? 0),
      clientIsPlaying: Boolean(payload.clientIsPlaying),
    });
    return { ok: true };
  }
  if (event === 'video:unavailable') return { ok: true };
  if (event === 'chat:send') {
    socket.emit('chat-message', { roomId, pseudo: roomContext?.pseudo, content: payload.text });
    return { ok: true };
  }

  // Ces fonctions ne sont pas proposées par le backend actuel.
  if (event.startsWith('playlist:') || event.startsWith('host:')) {
    return Promise.reject(makeError('Cette fonction n’est pas encore disponible sur le backend.', 'UNSUPPORTED'));
  }
  return backendAck(event, payload);
}

