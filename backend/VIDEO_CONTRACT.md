# Contrat d'événements Socket.IO — Module Vidéo & Synchronisation

Ce document définit l'interface officielle entre le backend et le frontend pour la gestion du lecteur YouTube et de la synchronisation temps réel.

## Tableau des événements

| Événement | Direction | Données envoyées (Payload) | Réponse / Diffusion serveur |
| :--- | :--- | :--- | :--- |

| `video-load` | Client -> Serveur | `{ roomId, url }` *(ou `videoId`)* | Valide le lien, remet à `0s` en pause et diffuse `video-state-update` (`action: 'load'`) à **toute** la room (`io.to`). |

| `video-play` | Client -> Serveur | `{ roomId, currentTime }` | Passe `isPlaying: true` et diffuse `video-state-update` (`action: 'play'`) aux **autres** participants (`socket.to`). |

| `video-pause` | Client -> Serveur | `{ roomId, currentTime }` | Passe `isPlaying: false` et diffuse `video-state-update` (`action: 'pause'`) aux **autres** participants (`socket.to`). |

| `video-seek` | Client -> Serveur | `{ roomId, currentTime }` | Met à jour la position et diffuse `video-state-update` (`action: 'seek'`) aux **autres** participants (`socket.to`). |

| `video-state-update` | Serveur -> Clients | `{ videoId, currentTime, isPlaying, action }` | Le client applique l'état sur son player YouTube (en ignorant temporairement ses propres événements pour éviter les boucles). |

| `video-sync-check` | Client -> Serveur | `{ roomId, clientTime, clientIsPlaying }` | Heartbeat envoyé toutes les **5 secondes** par chaque client pour vérifier son décalage. |

| `video-force-sync` | Serveur -> Client | `{ videoId, currentTime, isPlaying, drift }` | Envoyé **uniquement** au client qui a plus de `2.0s` de dérive pour forcer un `seekTo`. |

| `join-room` *(callback)* | Serveur -> Client | `{ ok: true, videoState: { videoId, currentTime, isPlaying } }` | Permet à un nouvel arrivant de se caler immédiatement sur la vidéo en cours (exigence F7). |