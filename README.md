# Portfolio — Manel LALEG

Portfolio de **Manel Laleg**, étudiante en **BTS SIO option SLAM** en alternance chez Aptitudes Méditerranée, future ingénieure d'affaires dans l'intelligence artificielle.

## Architecture

```
portfolio/
├── index.html          Accueil, chambre 3D (le contenu de chaque objet est dans un <template>)
├── cv.html             CV en français / anglais, imprimable en PDF
├── css/style.css       Toute la mise en forme
├── js/main.js          Horloge, porte, fenêtres des objets, mode liste, langue du CV
├── js/config.js        ← À MODIFIER : livres (compétences + niveaux), cadres (images), calendrier, post-it
├── js/chambre.js       La chambre en 3D (Three.js) : pièce, meubles, lumières, clics, caméra
├── js/lib/             Three.js (fichiers de la bibliothèque, licence MIT) : le site marche sans internet
└── images/             Photos et captures de projets
```


## Technologies

HTML5, CSS3 (variables, grid, flexbox, animations, media queries, styles d'impression), JavaScript (modules ES, IntersectionObserver, URLSearchParams), Three.js 0.170 (WebGL).

## Choix techniques

- **Site statique** : pas de base de données, donc rapide, simple à héberger et sans surface d'attaque côté serveur.
- **Three.js rangé dans le projet** (et pas chargé depuis internet) : le site fonctionne hors ligne, et la version est figée.
- **CV bilingue** : chaque texte existe en `lang="fr"` et `lang="en"` ; le CSS masque la langue non choisie. La langue est passée dans l'adresse (`cv.html?lang=en`), ce qui permet de partager directement le CV en anglais.
- **Accessibilité** : lien d'évitement, navigation au clavier, textes alternatifs, respect du réglage « réduire les animations ».
