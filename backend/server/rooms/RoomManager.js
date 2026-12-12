const { randomUUID } = require('crypto');
const EMPTY_ROOM_GRACE_MS = 60_000;

class RoomManager {
  constructor() {
    // Map qui stocke tous les salons en mémoire
    // clé = roomId, valeur = objet salon
    this.rooms = new Map();
  }

  // Créer un nouveau salon
  createRoom(hostPseudo) {
    const roomId = randomUUID().slice(0, 8); // ID court
    const code = Math.random().toString(36).substring(2, 8).toUpperCase(); // Code court

    const room = {
      id: roomId,
      code: code,
      hostPseudo: hostPseudo,
      createdAt: new Date(),
      currentVideoId: null,
      currentTime: 0,
      isPlaying: false,
      lastUpdate: Date.now(),
      participants: [],
      chatHistory: []
    };

    this.rooms.set(roomId, room);
    return room;
  }

  // Trouver un salon par code
  getRoomByCode(code) {
    if (typeof code !== 'string') return null;
    const wanted = code.trim().toUpperCase();
    for (const room of this.rooms.values()) {
      if (room.code === wanted) {
        return room;
      }
    }
    return null;
  }
  // Trouver un salon par ID
  getRoomById(roomId) {
    return this.rooms.get(roomId) || null;
  }

  isPseudoTaken(roomId, pseudo, socketId) {
    const room = this.getRoomById(roomId);
    if (!room) return false;
    const wanted = pseudo.trim().toLowerCase();
    return room.participants.some(
      p => p.idSocket !== socketId && p.pseudo.toLowerCase() === wanted
    );
  }

  // Ajouter un participant
  addParticipant(roomId, participant) {
    const room = this.getRoomById(roomId);
    if (!room) return null;
    if (room.participants.some(p => p.idSocket === participant.idSocket)) return room;

    clearTimeout(room.emptyTimeout);
    room.participants.push(participant);
    return room;
  }

  // Retirer un participant
  removeParticipant(roomId, socketId, allowReconnect = false) {
    const room = this.getRoomById(roomId);
    if (!room) return null;

    room.participants = room.participants.filter(p => p.idSocket !== socketId);

    if (room.participants.length === 0) {
      clearTimeout(room.emptyTimeout);
      if (allowReconnect) {
        room.emptyTimeout = setTimeout(() => {
          if (this.rooms.get(roomId) === room) this.rooms.delete(roomId);
        }, EMPTY_ROOM_GRACE_MS);
        room.emptyTimeout.unref();
        return room;
      }
      this.rooms.delete(roomId);
      return null;
    }

    return room;
  }

  // Mettre à jour l’état de la vidéo
  updateVideoState(roomId, { videoId, currentTime, isPlaying }) {
    const room = this.getRoomById(roomId);
    if (!room) return null;

    if (videoId !== undefined) room.currentVideoId = videoId;
    if (currentTime !== undefined) room.currentTime = currentTime;
    if (isPlaying !== undefined) room.isPlaying = isPlaying;
    room.lastUpdate = Date.now();

    return room;
  }
  // Calculer l'état vidéo exact à l'instant T (pour F7 et la resynchronisation)
  getComputedVideoState(roomId) {
    const room = this.getRoomById(roomId);
    if (!room) return null;

    let computedTime = room.currentTime || 0;

    // On ajoute le temps écoulé uniquement si la vidéo tourne
    if (room.isPlaying && room.lastUpdate) {
      const elapsedSeconds = (Date.now() - room.lastUpdate) / 1000;
      computedTime += elapsedSeconds;
    }

    return {
      videoId: room.currentVideoId,
      currentTime: Number(computedTime.toFixed(2)),
      isPlaying: room.isPlaying,
    };
  }
}

module.exports = new RoomManager();
