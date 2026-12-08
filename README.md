# Portfolio — Manel Laleg

Portfolio de **Manel Laleg**, étudiante en **BTS SIO option SLAM** en alternance chez Aptitudes Méditerranée, future ingénieure d'affaires dans l'intelligence artificielle.

## Voir le site

- **Dans NetBeans** : clic droit sur `index.html` > *Run File* (NetBeans lance un petit serveur local).
- **En ligne** : GitHub Pages (Settings > Pages > branche `main`).
- ⚠️ Un double-clic sur `index.html` ne suffit pas : la chambre 3D utilise des *modules JavaScript*, que les navigateurs bloquent pour les fichiers ouverts directement (`file://`). Il faut passer par un serveur (NetBeans, GitHub Pages, WampServer…).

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

## Le concept : une chambre en 3D

Le visiteur ouvre la porte (animée en 3D) et entre dans une chambre réalisée avec **Three.js** (bleu nuit, rose poudré, lavande, touches dorées). Chaque objet est cliquable :
1. les 3 écrans → projets · 2. le tableau blanc → architecture MVC en PHP · 3. les cadres → certificats et photos · 4. la bibliothèque → compétences (un livre par technologie)
5. le porte-documents → CV FR/EN · 6. l'enveloppe → contact · 7. le balcon → projet professionnel · 8. le calendrier → parcours

Survoler un livre le fait sortir de l'étagère ; un clic ouvre sa fiche (catégorie, niveau, description). Un clic sur un cadre affiche l'image en grand. Survoler l'horloge affiche l'heure de Paris (`Intl.DateTimeFormat`, fuseau `Europe/Paris`).

**Modifier le contenu sans toucher à la 3D :** tout se règle dans `js/config.js`. Pour ajouter une image dans un cadre, placer le fichier dans `images/` puis écrire son chemin, par exemple `image: 'images/secnum.jpg'`.

Tous les objets sont construits à partir de formes simples (boîtes, cylindres, sphères) ; les textes (écran, tableau, diplôme) sont dessinés sur un `<canvas>` puis plaqués sur les objets (`CanvasTexture`). Un `Raycaster` détecte l'objet cliqué. La caméra est « à la première personne » : on marche avec ZQSD / WASD / flèches à hauteur des yeux (1,60 m), avec des collisions contre les murs et les meubles. Un « mode liste » donne accès au même contenu sans 3D.

## Technologies

HTML5, CSS3 (variables, grid, flexbox, animations, media queries, styles d'impression), JavaScript (modules ES, IntersectionObserver, URLSearchParams), Three.js 0.170 (WebGL).

## Choix techniques

- **Site statique** : pas de base de données, donc rapide, simple à héberger et sans surface d'attaque côté serveur.
- **Three.js rangé dans le projet** (et pas chargé depuis internet) : le site fonctionne hors ligne, et la version est figée.
- **CV bilingue** : chaque texte existe en `lang="fr"` et `lang="en"` ; le CSS masque la langue non choisie. La langue est passée dans l'adresse (`cv.html?lang=en`), ce qui permet de partager directement le CV en anglais.
- **Accessibilité** : lien d'évitement, navigation au clavier, textes alternatifs, respect du réglage « réduire les animations ».
