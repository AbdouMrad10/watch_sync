const { test, describe, beforeEach } = require('node:test');
const assert = require('node:assert');
const roomManager = require('./rooms/RoomManager');

describe('RoomManager', () => {
  // Avant chaque test, on vide les salons pour partir d'un état propre
  beforeEach(() => roomManager.rooms.clear());

  test('createRoom crée un salon avec id et code', () => {
    const room = roomManager.createRoom('Alice');
    assert.ok(room.id);
    assert.ok(room.code);
    assert.strictEqual(room.hostPseudo, 'Alice');
    assert.strictEqual(roomManager.getRoomById(room.id), room);
  });

  test('getRoomByCode ignore la casse et les espaces', () => {
    const room = roomManager.createRoom('Alice');
    assert.strictEqual(roomManager.getRoomByCode(`  ${room.code.toLowerCase()} `), room);
    assert.strictEqual(roomManager.getRoomByCode('INCONNU'), null);
    assert.strictEqual(roomManager.getRoomByCode(undefined), null);
  });

  test('getRoomById renvoie null pour un salon inexistant', () => {
    assert.strictEqual(roomManager.getRoomById('faux'), null);
  });

  test('isPseudoTaken détecte un pseudo déjà pris (sans tenir compte de la casse)', () => {
    const room = roomManager.createRoom('Alice');
    roomManager.addParticipant(room.id, { idSocket: 's1', pseudo: 'Alice' });
    assert.strictEqual(roomManager.isPseudoTaken(room.id, 'alice', 's2'), true);
    assert.strictEqual(roomManager.isPseudoTaken(room.id, 'Bob', 's2'), false);
    // Le même socket peut garder son propre pseudo
    assert.strictEqual(roomManager.isPseudoTaken(room.id, 'Alice', 's1'), false);
  });

  test('addParticipant n’ajoute pas deux fois le même socket', () => {
    const room = roomManager.createRoom('Alice');
    roomManager.addParticipant(room.id, { idSocket: 's1', pseudo: 'Alice' });
    roomManager.addParticipant(room.id, { idSocket: 's1', pseudo: 'Alice' });
    assert.strictEqual(room.participants.length, 1);
  });

  test('addParticipant renvoie null si le salon n’existe pas', () => {
    assert.strictEqual(
      roomManager.addParticipant('faux', { idSocket: 's1', pseudo: 'Alice' }),
      null
    );
  });

  test('removeParticipant supprime le salon quand il est vide', () => {
    const room = roomManager.createRoom('Alice');
    roomManager.addParticipant(room.id, { idSocket: 's1', pseudo: 'Alice' });
    roomManager.addParticipant(room.id, { idSocket: 's2', pseudo: 'Bob' });

    // Un participant part : le salon reste
    assert.ok(roomManager.removeParticipant(room.id, 's1'));
    assert.strictEqual(room.participants.length, 1);

    // Le dernier part : le salon est supprimé
    assert.strictEqual(roomManager.removeParticipant(room.id, 's2'), null);
    assert.strictEqual(roomManager.getRoomById(room.id), null);
  });

  test('updateVideoState met à jour seulement les champs fournis', () => {
    const room = roomManager.createRoom('Alice');
    roomManager.updateVideoState(room.id, { videoId: 'abc', currentTime: 0, isPlaying: false });
    roomManager.updateVideoState(room.id, { currentTime: 42, isPlaying: true });
    assert.strictEqual(room.currentVideoId, 'abc'); // inchangé
    assert.strictEqual(room.currentTime, 42);
    assert.strictEqual(room.isPlaying, true);
  });

  test('updateVideoState renvoie null si le salon n’existe pas', () => {
    assert.strictEqual(roomManager.updateVideoState('faux', { currentTime: 1 }), null);
  });
});