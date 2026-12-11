const { randomUUID } = require('crypto');
const roomManager = require('../rooms/RoomManager');
const { registerChatHandlers } = require('./chatHandlers');
const { extractYouTubeId } = require('../utils/youtube');

const MAX_DRIFT_SECONDS = 2.0;

module.exports = function registerSocketHandlers(io, socket) {
  // Création d'un salon (F1)
  socket.on('create-room', ({ username }, callback) => {
    const room = roomManager.createRoom(username);
    callback?.({ roomId: room.id, code: room.code });
  });

  // Rejoindre un salon (F2) : par code, avec contrôle du pseudo
  socket.on('join-room', ({ code, username, resumeToken }, callback) => {
    if (typeof username !== 'string' || !username.trim()) {
      return callback?.({ ok: false, error: 'Pseudo invalide' });
    }
    const room = roomManager.getRoomByCode(code);
    if (!room) return callback?.({ ok: false, error: 'Code invalide' });

    const roomId = room.id;
    if (roomManager.isPseudoTaken(roomId, username, socket.id)) {
      const participant = room.participants.find(
        (p) => p.idSocket !== socket.id && p.pseudo.toLowerCase() === username.trim().toLowerCase()
      );
      const previousSocket = io.sockets.sockets.get(participant.idSocket);
      if (!resumeToken || previousSocket?.data.resumeToken !== resumeToken) {
        return callback?.({ ok: false, error: 'Pseudo déjà pris' });
      }
      previousSocket.leave(roomId);
      previousSocket.data.roomId = null;
      previousSocket.data.resumeToken = null;
      roomManager.removeParticipant(roomId, previousSocket.id, true);
    }

    socket.join(roomId);
    socket.data.roomId = roomId;
    socket.data.resumeToken = randomUUID();
    roomManager.addParticipant(roomId, {
      idSocket: socket.id,
      pseudo: username,
    });

    // Historique du chat (Abdou) + liste des participants (Yahia)
    socket.emit('chat-history', room.chatHistory);
    io.to(roomId).emit('participants-update', room.participants);

    // Resynchronisation vidéo à l'arrivée (F7 - Badr)
    const videoState = roomManager.getComputedVideoState(roomId);

    callback?.({
      ok: true,
      roomId,
      videoState,
      resumeToken: socket.data.resumeToken,
    });
  });

  // --- Événements vidéo (module synchronisation - Badr) ---

  // Chargement d'une vidéo (F4) : accepte { url } ou { videoId }
  socket.on('video-load', ({ roomId, url, videoId }, callback) => {
    if (socket.data.roomId !== roomId) return;

    const extractedId = extractYouTubeId(url || videoId);
    if (!extractedId) {
      return callback?.({ ok: false, error: 'Lien ou identifiant YouTube invalide' });
    }

    const room = roomManager.updateVideoState(roomId, {
      videoId: extractedId,
      currentTime: 0,
      isPlaying: false,
    });
    if (!room) return;

    const state = roomManager.getComputedVideoState(roomId);
    io.to(roomId).emit('video-state-update', { ...state, action: 'load' });
    callback?.({ ok: true, videoState: state });
  });

  // Lecture (F3)
  socket.on('video-play', ({ roomId, currentTime }) => {
    if (socket.data.roomId !== roomId) return;
    if (typeof currentTime !== 'number' || currentTime < 0) return;

    const room = roomManager.updateVideoState(roomId, { currentTime, isPlaying: true });
    if (!room) return;

    const state = roomManager.getComputedVideoState(roomId);
    socket.to(roomId).emit('video-state-update', { ...state, action: 'play' });
  });

  // Pause (F3)
  socket.on('video-pause', ({ roomId, currentTime }) => {
    if (socket.data.roomId !== roomId) return;
    if (typeof currentTime !== 'number' || currentTime < 0) return;

    const room = roomManager.updateVideoState(roomId, { currentTime, isPlaying: false });
    if (!room) return;

    const state = roomManager.getComputedVideoState(roomId);
    socket.to(roomId).emit('video-state-update', { ...state, action: 'pause' });
  });

  // Déplacement dans la barre de temps (F3)
  socket.on('video-seek', ({ roomId, currentTime }) => {
    if (socket.data.roomId !== roomId) return;
    if (typeof currentTime !== 'number' || currentTime < 0) return;

    const room = roomManager.updateVideoState(roomId, { currentTime });
    if (!room) return;

    const state = roomManager.getComputedVideoState(roomId);
    socket.to(roomId).emit('video-state-update', { ...state, action: 'seek' });
  });

  // Vérification périodique de la dérive (< 2 secondes)
  socket.on('video-sync-check', ({ roomId, clientTime, clientIsPlaying }) => {
    if (socket.data.roomId !== roomId) return;
    if (typeof clientTime !== 'number') return;

    const serverState = roomManager.getComputedVideoState(roomId);
    if (!serverState || !serverState.videoId) return;

    const drift = Math.abs(serverState.currentTime - clientTime);
    const stateMismatch = Boolean(clientIsPlaying) !== serverState.isPlaying;

    if (drift > MAX_DRIFT_SECONDS || stateMismatch) {
      socket.emit('video-force-sync', {
        ...serverState,
        drift: Number(drift.toFixed(2)),
      });
    }
  });

  // Quitter volontairement le salon
  socket.on('leave-room', () => {
    const roomId = socket.data.roomId;
    if (!roomId) return;
    socket.leave(roomId);
    socket.data.roomId = null;
    socket.data.resumeToken = null;
    const room = roomManager.removeParticipant(roomId, socket.id);
    if (room) io.to(roomId).emit('participants-update', room.participants);
  });

  // Déconnexion (fermeture onglet / perte réseau)
  socket.on('disconnect', () => {
    const roomId = socket.data.roomId;
    if (!roomId) return;
    socket.leave(roomId);
    socket.data.roomId = null;
    const room = roomManager.removeParticipant(roomId, socket.id, true);
    if (room) io.to(roomId).emit('participants-update', room.participants);
  });

  registerChatHandlers(io, socket);
};
