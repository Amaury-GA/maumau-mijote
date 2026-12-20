# Maumau mijote

Application web (PWA) de cuisine, installable sur smartphone et utilisable hors ligne.

- **Recettes** : photos, catégories, favoris, recherche, quantités ajustées au nombre de personnes.
- **Planning** : repas du midi et du soir sur la semaine.
- **Courses** : liste à cocher, alimentée à la main ou depuis les recettes.
- **Sauvegarde** : export et import d'un fichier JSON.

Toutes les données restent dans le navigateur du téléphone (IndexedDB). Rien n'est envoyé sur un serveur.
Pensez à exporter une sauvegarde de temps en temps.

## Installation

Le site est servi par GitHub Pages. Ouvrez son adresse sur le téléphone, puis :

- **iPhone (Safari)** : Partager > Sur l'écran d'accueil.
- **Android (Chrome)** : menu ⋮ > Installer l'application.

## Mise à jour

Après une modification des fichiers, incrémentez `VERSION` dans `sw.js` pour que les téléphones récupèrent la nouvelle version.
