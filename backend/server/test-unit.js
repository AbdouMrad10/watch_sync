const assert = require('assert');
const { extractYouTubeId } = require('./utils/youtube');
const roomManager = require('./rooms/RoomManager');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function runUnitTests() {
  console.log('=== Démarrage des tests unitaires (Module Vidéo) ===\n');

  // --- PARTIE 1 : Tests de extractYouTubeId ---
  assert.strictEqual(
    extractYouTubeId('https://www.youtube.com/watch?v=dQw4w9WgXcQ'),
    'dQw4w9WgXcQ',
    'Doit extraire l’ID depuis une URL standard'
  );
  assert.strictEqual(
    extractYouTubeId('https://youtu.be/dQw4w9WgXcQ?t=42'),
    'dQw4w9WgXcQ',
    'Doit extraire l’ID depuis un lien court youtu.be avec paramètres'
  );
  assert.strictEqual(
    extractYouTubeId('dQw4w9WgXcQ'),
    'dQw4w9WgXcQ',
    'Doit accepter un ID brut de 11 caractères'
  );
  assert.strictEqual(
    extractYouTubeId('https://www.google.com'),
    null,
    'Doit renvoyer null pour un lien non YouTube'
  );
  assert.strictEqual(
    extractYouTubeId(''),
    null,
    'Doit renvoyer null pour une chaîne vide'
  );
  console.log('1. [OK] Tous les cas de extractYouTubeId sont valides.');

  // --- PARTIE 2 : Tests de RoomManager (calcul du temps) ---
  // Cas inexistant
  assert.strictEqual(
    roomManager.getComputedVideoState('faux-id'),
    null,
    'Doit renvoyer null si le salon n’existe pas'
  );

  // Création d'un salon de test
  const room = roomManager.createRoom('TestHost');

  // Vidéo en pause à 20s : le temps ne doit pas avancer après 1 seconde d'attente
  roomManager.updateVideoState(room.id, {
    videoId: 'dQw4w9WgXcQ',
    currentTime: 20,
    isPlaying: false,
  });
  await sleep(1000);
  const pausedState = roomManager.getComputedVideoState(room.id);
  assert.strictEqual(pausedState.currentTime, 20, 'Le temps ne doit pas avancer en pause');
  assert.strictEqual(pausedState.isPlaying, false);
  console.log('2. [OK] Le temps reste figé quand la vidéo est en pause.');

  // Vidéo en lecture à 20s : après 1.5s, le temps calculé doit être autour de 21.5s
  roomManager.updateVideoState(room.id, {
    currentTime: 20,
    isPlaying: true,
  });
  await sleep(1500);
  const playingState = roomManager.getComputedVideoState(room.id);
  assert(
    playingState.currentTime >= 21.4 && playingState.currentTime <= 21.7,
    `Le temps calculé (${playingState.currentTime}s) doit refléter le temps écoulé`
  );
  console.log(`3. [OK] Le temps avance correctement en lecture (${playingState.currentTime}s).`);

  console.log('\n=== Tous les tests unitaires sont passés avec succès ! ===');
}

runUnitTests().catch((err) => {
  console.error('Échec d’un test unitaire :', err);
  process.exit(1);
});