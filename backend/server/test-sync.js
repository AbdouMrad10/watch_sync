const { io } = require('socket.io-client');
const assert = require('assert');

const SERVER_URL = 'http://localhost:3001'; // Vérifie que le port correspond à ton index.js
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function runTests() {
  console.log('=== Démarrage des tests Backend SyncWatch ===\n');

  const alice = io(SERVER_URL);
  const bob = io(SERVER_URL);

  await Promise.all([
    new Promise((r) => alice.on('connect', r)),
    new Promise((r) => bob.on('connect', r)),
  ]);
  console.log('1. [OK] Alice et Bob connectés au serveur.');

  // Alice crée et rejoint le salon
  const { roomId } = await new Promise((r) => {
    alice.emit('create-room', { username: 'Alice' }, r);
  });
  await new Promise((r) => {
    alice.emit('join-room', { roomId, username: 'Alice' }, r);
  });
  console.log(`2. [OK] Salon créé et rejoint par Alice (roomId: ${roomId}).`);

  // Alice charge une vidéo avec une URL complète (F4)
  const loadRes = await new Promise((r) => {
    alice.emit('video-load', { roomId, url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' }, r);
  });
  assert.strictEqual(loadRes.ok, true);
  assert.strictEqual(loadRes.videoState.videoId, 'dQw4w9WgXcQ');
  console.log('3. [OK] Extraction ID YouTube et chargement validés (F4).');

  // Alice lance Play à 10s
  alice.emit('video-play', { roomId, currentTime: 10 });
  console.log('4. [OK] Alice lance la lecture à 10s. Attente de 3 secondes...');
  await sleep(3000);

  // Bob rejoint en retard (Test F7)
  const joinRes = await new Promise((r) => {
    bob.emit('join-room', { roomId, username: 'Bob' }, r);
  });
  console.log('5. [OK] État reçu par Bob à son arrivée (F7) :', joinRes.videoState);
  assert(joinRes.videoState.currentTime >= 12.8 && joinRes.videoState.currentTime <= 13.5);
  assert.strictEqual(joinRes.videoState.isPlaying, true);

  // Simulation d'une dérive > 2s chez Bob
  const forceSyncPromise = new Promise((r) => bob.once('video-force-sync', r));
  bob.emit('video-sync-check', { roomId, clientTime: 4, clientIsPlaying: true });
  const syncOrder = await forceSyncPromise;
  console.log('6. [OK] Dérive détectée (> 2s), ordre video-force-sync reçu :', syncOrder);

  alice.disconnect();
  bob.disconnect();
  console.log('\n=== Tous les tests sont passés avec succès ! ===');
  process.exit(0);
}

runTests().catch((err) => {
  console.error('Échec d’un test :', err);
  process.exit(1);
});