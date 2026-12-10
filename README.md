# Tableau IA

Appli pour téléphone qui réunit cinq widgets : Classement des IA, Classement des outils IA, Classement des plateformes IA, Créateurs de sites IA et Actualités IA.

Ouvrir sur le téléphone : https://cluster10100-commits.github.io/Tableau-IA/ puis « Ajouter à l'écran d'accueil » (Android : menu ⋮ de Chrome, « Installer l'application »).

- `index.html` : barre d'onglets et thème commun.
- `w/` : les cinq widgets (copies des maquettes), `dc-mobile.js` les affiche.
- `sw.js` : garde l'appli disponible hors ligne.
- `outils/build.py` : régénère `w/*.html` à partir des maquettes (`python3 outils/build.py <dossier des maquettes> w`).

Données de démonstration pour l'instant.
