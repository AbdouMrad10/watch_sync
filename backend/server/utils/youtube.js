// backend/server/utils/youtube.js
function extractYouTubeId(input) {
  if (!input || typeof input !== 'string') return null;
  const trimmed = input.trim();

  // Cas 1 : C'est déjà un ID YouTube valide (11 caractères)
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return trimmed;
  }

  // Cas 2 : C'est une URL (youtube.com/watch?v=..., youtu.be/..., embed/, shorts/)
  const regex = /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/;
  const match = trimmed.match(regex);
  return match ? match[1] : null;
}

module.exports = { extractYouTubeId };