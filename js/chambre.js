/* ==========================================================================
   Ma chambre en 3D — réalisée avec Three.js
   Le contenu (livres, cadres, calendrier, post-it) se règle dans js/config.js.
   Sommaire :
     1. Préparation (moteur de rendu, scène, caméra, contrôles)
     2. Outils (boîtes, textes dessinés, objets cliquables)
     3. La pièce (sol, murs avec ouvertures, plafond, tapis)
     4. La porte d'entrée (mur de gauche)
     5. Le tableau blanc : architecture MVC
     6. La bibliothèque : un livre par technologie
     7. Le calendrier et les post-it
     7 bis. Le tableau en liège (mur d'en face) : post-it RGPD et cybersécurité
     8. Les cadres (certificats, photos)
     9. L'horloge (heure de Paris)
    10. Le bureau : 3 écrans, ordinateur portable, lampe, enveloppe, CV
    11. Le balcon (mur de droite)
    12. Les lumières (et le mode jour / nuit)
    13. Les étiquettes, la barre de navigation et l'infobulle de l'horloge
    14. Souris : survol et clic (Raycaster)
    15. Caméra : déplacements et entrée dans la chambre
    16. Boucle d'animation
   Navigation « à la première personne » : on marche dans la chambre, les yeux à 1,60 m du sol.
   Repère : x = gauche/droite, y = hauteur, z = profondeur. 1 = 1 mètre.
   La chambre va de x = -3 à 3, de z = -2.5 (mur du fond) à 2.5, et fait 2.8 m de haut.
   ========================================================================== */

import * as THREE from 'three';
import { cadres, livres, calendrier, postIts, murRgpd, murCyber } from './config.js';

/* ---------- 1. Préparation ---------- */
const conteneur = document.querySelector('.scene');
const calqueEtiquettes = document.querySelector('.etiquettes-3d');

let rendu;
try {
    rendu = new THREE.WebGLRenderer({ antialias: true });
} catch (erreur) {
    conteneur.querySelector('.scene-chargement').textContent = 'La 3D n\'est pas disponible sur cet appareil : voici la version liste.';
    if (window.passerEnModeListe) { window.passerEnModeListe(); }
    throw erreur;
}
rendu.setPixelRatio(Math.min(window.devicePixelRatio, 2));
rendu.shadowMap.enabled = true;
rendu.shadowMap.type = THREE.PCFSoftShadowMap;
rendu.outputColorSpace = THREE.SRGBColorSpace;
conteneur.appendChild(rendu.domElement);
conteneur.querySelector('.scene-chargement').remove();

const scene = new THREE.Scene();
scene.background = new THREE.Color('#0E1330');

// Caméra : on commence dans le couloir, face à la porte (mur de gauche de la chambre)
const camera = new THREE.PerspectiveCamera(55, 1, 0.05, 60);
camera.position.set(-5.9, 1.3, 1.3);

// Caméra « à la première personne » : on est debout, les yeux à hauteur humaine
const HAUTEUR_YEUX = 1.6;   // en mètres (le bureau fait 0,76 m, la porte 2,10 m)
let lacet = 0;              // tourner la tête à gauche / à droite (radians)
let tangage = 0;            // lever / baisser les yeux
function appliquerRegard() { camera.rotation.set(tangage, lacet, 0, 'YXZ'); }
// Tourne la tête vers un point précis de la pièce
function orienterVers(cible) {
    const d = new THREE.Vector3().subVectors(cible, camera.position);
    lacet = Math.atan2(-d.x, -d.z);
    tangage = Math.atan2(d.y, Math.hypot(d.x, d.z));
    appliquerRegard();
}
orienterVers(new THREE.Vector3(-3, 1.2, 1.3));
let facteurZoom = 1;        // molette : zoom raisonnable (de 0,7 à 1,25)

function redimensionner() {
    const largeur = conteneur.clientWidth;
    const hauteur = conteneur.clientHeight;
    rendu.setSize(largeur, hauteur, false);
    camera.aspect = largeur / hauteur;
    camera.fov = (camera.aspect < 1 ? 80 : 65) / facteurZoom;   // champ de vision proche de celui de l'œil
    camera.updateProjectionMatrix();
}
new ResizeObserver(redimensionner).observe(conteneur);
redimensionner();

/* ---------- 2. Outils ---------- */
// Palette (cahier des charges : bleu nuit, rose poudré, beige crème, blanc cassé, lavande, doré)
const BLEU_NUIT = '#1B2550';
const BLEU_PROFOND = '#2A3A78';
const ROSE_POUDRE = '#E8B4C4';
const BEIGE = '#EADBC8';
const BLANC_CASSE = '#F7F3EE';
const LAVANDE = '#C9BFEA';
const VIOLET_PASTEL = '#A99BDB';
const OR = '#C9A227';
const HAUTEUR = 2.8;

function boite(l, h, p, couleur, x, y, z, options = {}) {
    const materiau = options.materiau || new THREE.MeshStandardMaterial({ color: couleur, roughness: options.rugosite ?? 0.8, metalness: options.metal ?? 0 });
    const maille = new THREE.Mesh(new THREE.BoxGeometry(l, h, p), materiau);
    maille.position.set(x, y, z);
    maille.castShadow = options.ombre !== false;
    maille.receiveShadow = true;
    return maille;
}
function cylindre(rHaut, rBas, h, couleur, x, y, z, options = {}) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rHaut, rBas, h, options.segments || 24), new THREE.MeshStandardMaterial({ color: couleur, roughness: options.rugosite ?? 0.6, metalness: options.metal ?? 0 }));
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
}
// Dessine sur un « canvas » 2D puis l'utilise comme image (texture) sur un objet 3D
function texture(largeur, hauteur, dessiner) {
    const canvas = document.createElement('canvas');
    canvas.width = largeur;
    canvas.height = hauteur;
    dessiner(canvas.getContext('2d'), largeur, hauteur);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
}
// Un plan avec une image, tourné face à la pièce
function affiche(tex, largeur, hauteur, x, y, z, rotationY = 0, basique = false) {
    const mat = basique ? new THREE.MeshBasicMaterial({ map: tex }) : new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7 });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(largeur, hauteur), mat);
    m.position.set(x, y, z);
    m.rotation.y = rotationY;
    return m;
}
const FEUTRE = '"Segoe Print", "Bradley Hand", "Comic Sans MS", cursive';

// Objets cliquables : des groupes qui portent un numéro (1 à 8)
const objetsCliquables = [];
function groupeObjet(numero, nom) {
    const groupe = new THREE.Group();
    groupe.userData = { objet: numero, nom: nom };
    objetsCliquables.push(groupe);
    scene.add(groupe);
    return groupe;
}

/* ---------- 3. La pièce ---------- */
const texParquet = texture(256, 256, (ctx, l, h) => {
    ctx.fillStyle = '#D9BE9C'; ctx.fillRect(0, 0, l, h);
    ctx.strokeStyle = '#C4A47F'; ctx.lineWidth = 3;
    for (let i = 0; i <= 4; i++) { ctx.beginPath(); ctx.moveTo(0, i * 64); ctx.lineTo(l, i * 64); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(128, 0); ctx.lineTo(128, 64); ctx.moveTo(60, 128); ctx.lineTo(60, 192); ctx.moveTo(200, 64); ctx.lineTo(200, 128); ctx.stroke();
});
texParquet.wrapS = texParquet.wrapT = THREE.RepeatWrapping;
texParquet.repeat.set(3, 2.5);
const sol = new THREE.Mesh(new THREE.PlaneGeometry(6, 5), new THREE.MeshStandardMaterial({ map: texParquet, roughness: 0.75 }));
sol.rotation.x = -Math.PI / 2;
sol.receiveShadow = true;
scene.add(sol);

const matMur = new THREE.MeshStandardMaterial({ color: '#D8D2EC', roughness: 0.95, side: THREE.DoubleSide });
function panneau(largeur, hauteur, x, y, z, rotationY) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(largeur, hauteur), matMur);
    m.position.set(x, y, z);
    m.rotation.y = rotationY;
    m.receiveShadow = true;
    scene.add(m);
}
// Plinthe blanche (une petite boîte au pied du mur)
function plinthe(longueur, x, z, rotationY) {
    const p = boite(longueur, 0.1, 0.02, BLANC_CASSE, x, 0.05, z, { ombre: false });
    p.rotation.y = rotationY;
    scene.add(p);
}
// Mur du fond (plein)
panneau(6, HAUTEUR, 0, HAUTEUR / 2, -2.5, 0);
plinthe(6, 0, -2.49, 0);
// Mur de gauche (x = -3) avec l'ouverture de la porte (z de 0.8 à 1.8, haute de 2.1)
panneau(3.3, HAUTEUR, -3, HAUTEUR / 2, -0.85, Math.PI / 2);
panneau(0.7, HAUTEUR, -3, HAUTEUR / 2, 2.15, Math.PI / 2);
panneau(1, HAUTEUR - 2.1, -3, 2.1 + (HAUTEUR - 2.1) / 2, 1.3, Math.PI / 2);
plinthe(3.3, -2.99, -0.85, Math.PI / 2);
plinthe(0.7, -2.99, 2.15, Math.PI / 2);
// Mur de droite (x = 3) avec l'ouverture du balcon (z de -1.3 à 0.3, haute de 2.2)
panneau(1.2, HAUTEUR, 3, HAUTEUR / 2, -1.9, -Math.PI / 2);
panneau(2.2, HAUTEUR, 3, HAUTEUR / 2, 1.4, -Math.PI / 2);
panneau(1.6, HAUTEUR - 2.2, 3, 2.2 + (HAUTEUR - 2.2) / 2, -0.5, -Math.PI / 2);
plinthe(1.2, 2.99, -1.9, -Math.PI / 2);
plinthe(2.2, 2.99, 1.4, -Math.PI / 2);
// Mur de devant (plein, derrière le visiteur)
panneau(6, HAUTEUR, 0, HAUTEUR / 2, 2.5, Math.PI);

// Plafond bleu nuit avec deux panneaux lumineux
const plafond = new THREE.Mesh(new THREE.PlaneGeometry(6, 5), new THREE.MeshStandardMaterial({ color: BLEU_NUIT, roughness: 1 }));
plafond.rotation.x = Math.PI / 2;
plafond.position.y = HAUTEUR;
scene.add(plafond);
const matPanneauLumineux = new THREE.MeshStandardMaterial({ color: '#E9E6FF', emissive: '#CFC8FF', emissiveIntensity: 0.5 });
for (const z of [-1.2, 1.0]) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.35), matPanneauLumineux);
    p.rotation.x = Math.PI / 2;
    p.position.set(0, HAUTEUR - 0.01, z);
    scene.add(p);
}

// Tapis rond rose poudré (deux disques pour la bordure)
const tapis = cylindre(1.35, 1.35, 0.015, ROSE_POUDRE, 0.5, 0.008, -0.7, { segments: 64, rugosite: 1 });
tapis.castShadow = false;
scene.add(tapis);
const tapisCentre = cylindre(1.05, 1.05, 0.017, '#F1CBD6', 0.5, 0.009, -0.7, { segments: 64, rugosite: 1 });
tapisCentre.castShadow = false;
scene.add(tapisCentre);

// Couloir devant la porte (vu avant d'entrer)
const couloir = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.MeshStandardMaterial({ color: '#15131C', roughness: 1 }));
couloir.rotation.x = -Math.PI / 2;
couloir.position.set(-6, 0, 1.3);
couloir.receiveShadow = true;
scene.add(couloir);
// Mur du couloir (côté extérieur de la chambre) : sombre, pour que seule la porte ressorte
const matMurCouloir = new THREE.MeshStandardMaterial({ color: '#1C1A24', roughness: 1 });
function panneauCouloir(largeur, hauteur, z, y) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(largeur, hauteur), matMurCouloir);
    m.position.set(-3.03, y, z);
    m.rotation.y = -Math.PI / 2;
    scene.add(m);
}
panneauCouloir(4.3, 4, -1.4, 2);          // à gauche de la porte
panneauCouloir(3, 4, 3.3, 2);             // à droite de la porte
panneauCouloir(1.2, 1.9, 1.3, 3.05);      // au-dessus de la porte
// Applique dorée au-dessus de la porte : c'est elle qui éclaire la porte dans le noir
scene.add(boite(0.08, 0.05, 0.36, OR, -3.08, 2.32, 1.3, { metal: 0.7, rugosite: 0.3 }));
scene.add(boite(0.03, 0.1, 0.03, OR, -3.05, 2.39, 1.3, { metal: 0.7, rugosite: 0.3 }));
scene.add(boite(0.06, 0.012, 0.3, '#FFE9C2', -3.1, 2.29, 1.3, { materiau: new THREE.MeshStandardMaterial({ color: '#FFE9C2', emissive: '#FFD9A0', emissiveIntensity: 2 }) }));
const lumiereApplique = new THREE.SpotLight('#FFD9A0', 14, 5, 0.75, 0.7, 1.5);
lumiereApplique.position.set(-3.25, 2.3, 1.3);
lumiereApplique.target.position.set(-3.1, 0.6, 1.3);
scene.add(lumiereApplique, lumiereApplique.target);

/* ---------- 4. La porte d'entrée ---------- */
// Elle tourne autour de sa charnière : on la place dans un « pivot » situé à la charnière
const pivotPorte = new THREE.Group();
pivotPorte.position.set(-3, 0, 1.8);
scene.add(pivotPorte);
pivotPorte.add(boite(0.05, 2.1, 1, BLEU_PROFOND, 0, 1.05, -0.5, { rugosite: 0.5 }));
// Moulures côté couloir et côté chambre, poignées dorées
for (const cote of [-1, 1]) {
    pivotPorte.add(boite(0.012, 0.8, 0.7, '#33478F', cote * 0.03, 1.55, -0.5));
    pivotPorte.add(boite(0.012, 0.7, 0.7, '#33478F', cote * 0.03, 0.6, -0.5));
    pivotPorte.add(new THREE.Mesh(new THREE.SphereGeometry(0.035, 16, 16), new THREE.MeshStandardMaterial({ color: OR, metalness: 0.8, roughness: 0.3 })).translateX(cote * 0.06).translateY(1.0).translateZ(-0.88));
}
// Carte avec mon nom (côté couloir)
const texPlaque = texture(512, 220, (ctx, l, h) => {
    ctx.fillStyle = '#FBF4EA';
    ctx.beginPath(); ctx.roundRect(4, 4, l - 8, h - 8, 22); ctx.fill();
    ctx.strokeStyle = 'rgba(201, 162, 39, 0.5)'; ctx.lineWidth = 3; ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = BLEU_NUIT; ctx.font = 'bold 54px Segoe UI, Arial';
    ctx.fillText('Manel Laleg', l / 2, 92);
    ctx.fillStyle = '#4CAF6A'; ctx.beginPath(); ctx.arc(44, 159, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5A6E5F'; ctx.font = '34px Consolas, "Courier New", monospace';
    ctx.fillText('Come in — it\'s open', l / 2 + 20, 170);
});
pivotPorte.add(affiche(texPlaque, 0.62, 0.27, -0.045, 1.45, -0.5, -Math.PI / 2, true));
// Encadrement blanc
scene.add(boite(0.12, 0.07, 1.14, BLANC_CASSE, -3, 2.135, 1.3));
scene.add(boite(0.12, 2.1, 0.07, BLANC_CASSE, -3, 1.05, 0.765));
scene.add(boite(0.12, 2.1, 0.07, BLANC_CASSE, -3, 1.05, 1.835));

/* ---------- 5. Le tableau blanc : architecture MVC ---------- */
const tableau = groupeObjet(2, 'Le tableau MVC');
const texMVC = texture(1100, 660, (ctx, l, h) => {
    ctx.fillStyle = '#FCFCFA'; ctx.fillRect(0, 0, l, h);
    // Traces d'effacement légères (réalisme)
    ctx.fillStyle = 'rgba(120,130,160,0.05)';
    for (let i = 0; i < 6; i++) { ctx.fillRect(80 + i * 160, 40 + (i % 3) * 180, 220, 60); }
    const noir = '#1F2330';
    const rouge = '#D0312D';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // Titre
    ctx.fillStyle = noir;
    ctx.font = `bold 50px ${FEUTRE}`;
    ctx.fillText('MVC – Model View Controller', 60, 80);
    ctx.strokeStyle = noir; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(60, 96); ctx.quadraticCurveTo(400, 90, 720, 100); ctx.stroke();
    // Trois blocs
    function bloc(x, y, titre, lignes, couleur) {
        ctx.strokeStyle = couleur; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 300, y + 3); ctx.lineTo(x + 298, y + 190); ctx.lineTo(x + 2, y + 188); ctx.closePath(); ctx.stroke();
        ctx.fillStyle = couleur; ctx.font = `bold 38px ${FEUTRE}`;
        ctx.fillText(titre, x + 22, y + 52);
        ctx.fillStyle = noir; ctx.font = `24px ${FEUTRE}`;
        lignes.forEach((t, i) => ctx.fillText(t, x + 22, y + 96 + i * 32));
    }
    bloc(60, 140, 'MODEL', ['- données', '- base de données', '  (requêtes SQL)'], noir);
    bloc(400, 140, 'CONTROLLER', ['- reçoit la requête', '- logique applicative', '- relie Model et View'], rouge);
    bloc(740, 140, 'VIEW', ['- interface', '- affichage des pages', '  (HTML / CSS)'], noir);
    // Flèches rouges
    function fleche(x1, y1, x2, y2) {
        ctx.strokeStyle = rouge; ctx.fillStyle = rouge; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        const a = Math.atan2(y2 - y1, x2 - x1);
        ctx.beginPath();
        ctx.moveTo(x2, y2);
        ctx.lineTo(x2 - 18 * Math.cos(a - 0.4), y2 - 18 * Math.sin(a - 0.4));
        ctx.lineTo(x2 - 18 * Math.cos(a + 0.4), y2 - 18 * Math.sin(a + 0.4));
        ctx.closePath(); ctx.fill();
    }
    fleche(398, 220, 366, 220);   // Controller → Model
    fleche(702, 220, 738, 220);   // Controller → View
    // Circulation des données
    ctx.fillStyle = noir; ctx.font = `bold 28px ${FEUTRE}`;
    ctx.fillText('Circulation :', 60, 400);
    ctx.font = `27px ${FEUTRE}`;
    function chaine(etapes, y) {
        let x = 60;
        etapes.forEach((t, i) => {
            ctx.fillStyle = t === 'Controller' ? rouge : noir;
            ctx.fillText(t, x, y);
            const largeurTexte = ctx.measureText(t).width;
            if (i < etapes.length - 1) { fleche(x + largeurTexte + 10, y - 9, x + largeurTexte + 52, y - 9); }
            x += largeurTexte + 66;
        });
    }
    chaine(['Utilisateur', 'Controller', 'Model', 'Base de données'], 450);
    chaine(['Controller', 'View', 'Utilisateur'], 510);
    // Petite note en rouge, entourée
    ctx.fillStyle = rouge; ctx.font = `26px ${FEUTRE}`;
    ctx.fillText('index.php = point d\'entrée unique !', 560, 600);
    ctx.strokeStyle = rouge; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(770, 590, 240, 34, -0.02, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = noir; ctx.font = `22px ${FEUTRE}`;
    ctx.fillText('PHP · PDO · requêtes préparées', 60, 600);
});
tableau.add(affiche(texMVC, 2.1, 1.26, -2.955, 1.62, -0.9, Math.PI / 2));
tableau.add(boite(0.035, 1.34, 2.18, '#B8BDC9', -2.98, 1.62, -0.9, { metal: 0.6, rugosite: 0.35 }));   // cadre alu
tableau.add(boite(0.08, 0.025, 0.7, '#B8BDC9', -2.93, 0.94, -0.9, { metal: 0.6, rugosite: 0.35 }));    // rebord à feutres
tableau.add(boite(0.02, 0.018, 0.13, '#1F2330', -2.92, 0.962, -1.1));   // feutre noir
tableau.add(boite(0.02, 0.018, 0.13, '#D0312D', -2.92, 0.962, -0.93));  // feutre rouge

/* ---------- 6. La bibliothèque ---------- */
const bibliotheque = groupeObjet(4, 'La bibliothèque');
const BIB_X = -2.35;          // centre du meuble
const BIB_Z = -2.28;
bibliotheque.add(boite(1.05, 2.0, 0.04, BLANC_CASSE, BIB_X, 1.0, -2.48));          // fond
bibliotheque.add(boite(0.04, 2.0, 0.42, BLANC_CASSE, BIB_X - 0.505, 1.0, BIB_Z));  // côtés
bibliotheque.add(boite(0.04, 2.0, 0.42, BLANC_CASSE, BIB_X + 0.505, 1.0, BIB_Z));
const ETAGERES = [0.04, 0.5, 0.96, 1.42, 1.98];
for (const y of ETAGERES) { bibliotheque.add(boite(1.05, 0.035, 0.42, BLANC_CASSE, BIB_X, y, BIB_Z)); }
// Boîtes de rangement en bas
bibliotheque.add(boite(0.44, 0.3, 0.34, '#D9D4E6', BIB_X - 0.24, 0.21, BIB_Z + 0.02));
bibliotheque.add(boite(0.44, 0.3, 0.34, BEIGE, BIB_X + 0.24, 0.21, BIB_Z + 0.02));
// Petit globe et objet déco sur le dessus
bibliotheque.add(new THREE.Mesh(new THREE.SphereGeometry(0.11, 20, 20), new THREE.MeshStandardMaterial({ color: '#3D5BA9', roughness: 0.5 })).translateX(BIB_X + 0.3).translateY(2.12).translateZ(BIB_Z));
bibliotheque.add(cylindre(0.05, 0.07, 0.1, ROSE_POUDRE, BIB_X - 0.3, 2.05, BIB_Z));

// Tranche d'un livre : le nom écrit verticalement
function texTranche(nom, couleur) {
    return texture(64, 320, (ctx, l, h) => {
        ctx.fillStyle = couleur; ctx.fillRect(0, 0, l, h);
        ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(0, 18, l, 4); ctx.fillRect(0, h - 22, l, 4);
        ctx.save();
        ctx.translate(l / 2, h / 2);
        ctx.rotate(-Math.PI / 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        let taille = 30;
        ctx.font = `bold ${taille}px Segoe UI, Arial`;
        while (ctx.measureText(nom).width > h - 60 && taille > 14) { taille -= 2; ctx.font = `bold ${taille}px Segoe UI, Arial`; }
        ctx.fillText(nom, 0, 0);
        ctx.restore();
    });
}
// On range les livres sur 3 étagères (de gauche à droite)
const livresMailles = [];
const PAR_ETAGERE = Math.ceil(livres.length / 3);
livres.forEach((livre, i) => {
    const etage = Math.floor(i / PAR_ETAGERE);
    const rang = i % PAR_ETAGERE;
    const epaisseur = 0.075 + (i % 3) * 0.01;
    const hauteurLivre = 0.3 + ((i * 7) % 4) * 0.02;
    const matCouverture = new THREE.MeshStandardMaterial({ color: livre.couleur, roughness: 0.7 });
    const matPages = new THREE.MeshStandardMaterial({ color: '#F4EEE2', roughness: 0.9 });
    const matTranche = new THREE.MeshStandardMaterial({ map: texTranche(livre.nom, livre.couleur), roughness: 0.6 });
    // Ordre des faces d'une boîte : +x, -x, +y, -y, +z (devant = la tranche), -z
    const maille = new THREE.Mesh(new THREE.BoxGeometry(epaisseur, hauteurLivre, 0.22), [matCouverture, matCouverture, matPages, matPages, matTranche, matCouverture]);
    const xDepart = BIB_X - 0.47;
    maille.position.set(xDepart + rang * 0.112 + epaisseur / 2, ETAGERES[etage + 1] + 0.018 + hauteurLivre / 2, BIB_Z + 0.06);
    maille.castShadow = true;
    maille.userData = { livre: i, zRepos: maille.position.z };
    bibliotheque.add(maille);
    livresMailles.push(maille);
});

/* ---------- 7. Le calendrier et les post-it ---------- */
const calendrierObjet = groupeObjet(8, 'Le calendrier');
const NOMS_MOIS = ['JANVIER', 'FÉVRIER', 'MARS', 'AVRIL', 'MAI', 'JUIN', 'JUILLET', 'AOÛT', 'SEPTEMBRE', 'OCTOBRE', 'NOVEMBRE', 'DÉCEMBRE'];
const texCalendrier = texture(400, 520, (ctx, l, h) => {
    ctx.fillStyle = BLANC_CASSE; ctx.fillRect(0, 0, l, h);
    ctx.fillStyle = '#D0312D'; ctx.fillRect(0, 0, l, 120);
    ctx.fillStyle = '#B12521'; ctx.fillRect(0, 0, l, 18);
    ctx.fillStyle = '#FFFFFF'; ctx.textAlign = 'center';
    ctx.font = 'bold 54px Segoe UI, Arial';
    ctx.fillText(NOMS_MOIS[calendrier.mois - 1], l / 2, 80);
    ctx.font = 'bold 22px Segoe UI, Arial';
    ctx.fillText(String(calendrier.annee), l / 2, 108);
    // Jours de la semaine (le calendrier français commence le lundi)
    const jours = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
    ctx.font = 'bold 20px Segoe UI, Arial';
    jours.forEach((j, i) => { ctx.fillStyle = i === 6 ? '#D0312D' : '#7A7F94'; ctx.fillText(j, 40 + i * 53, 160); });
    // Premier jour du mois : getDay() donne 0 = dimanche ; on le transforme pour commencer au lundi
    const premier = (new Date(calendrier.annee, calendrier.mois - 1, 1).getDay() + 6) % 7;
    const nbJours = new Date(calendrier.annee, calendrier.mois, 0).getDate();
    ctx.font = '24px Segoe UI, Arial';
    for (let jour = 1; jour <= nbJours; jour++) {
        const position = premier + jour - 1;
        const x = 40 + (position % 7) * 53;
        const y = 205 + Math.floor(position / 7) * 56;
        ctx.fillStyle = position % 7 === 6 ? '#D0312D' : '#2B2F45';
        ctx.fillText(String(jour), x, y);
        if (jour === calendrier.jourEntoure) {   // le jour entouré au feutre rouge
            ctx.strokeStyle = '#D0312D'; ctx.lineWidth = 4;
            ctx.beginPath(); ctx.ellipse(x, y - 8, 24, 21, -0.2, 0, Math.PI * 2); ctx.stroke();
        }
    }
});
calendrierObjet.add(affiche(texCalendrier, 0.5, 0.65, -1.35, 1.5, -2.485));
calendrierObjet.add(cylindre(0.012, 0.012, 0.02, '#555', -1.35, 1.84, -2.48));   // clou
// Post-it de la note du calendrier
function texPostIt(texteNote, couleur, taille = 30) {
    return texture(220, 220, (ctx, l, h) => {
        ctx.fillStyle = couleur; ctx.fillRect(0, 0, l, h);
        ctx.fillStyle = 'rgba(0,0,0,0.06)'; ctx.fillRect(0, 0, l, 26);
        ctx.fillStyle = '#2B2F45'; ctx.font = `${taille}px ${FEUTRE}`; ctx.textAlign = 'center';
        const lignes = texteNote.split('\n');
        lignes.forEach((t, i) => ctx.fillText(t, l / 2, h / 2 - (lignes.length - 1) * taille * 0.6 + i * taille * 1.2 + 8));
    });
}
const noteCalendrier = affiche(texPostIt(calendrier.note, '#FFE58A', 26), 0.24, 0.24, -1.02, 1.28, -2.48);
noteCalendrier.rotation.z = -0.08;
calendrierObjet.add(noteCalendrier);
// Autres post-it : à côté des écrans et sur le mur de droite
const placesPostIts = [
    { x: 1.95, y: 1.48, z: -2.485, ry: 0, rz: 0.06 },
    { x: 2.18, y: 1.32, z: -2.485, ry: 0, rz: -0.05 },
    { x: 2.99, y: 1.55, z: 1.0, ry: -Math.PI / 2, rz: 0.04 }
];
postIts.forEach((p, i) => {
    const place = placesPostIts[i % placesPostIts.length];
    const m = affiche(texPostIt(p.texte, p.couleur, 28), 0.17, 0.17, place.x, place.y, place.z, place.ry);
    m.rotation.z = place.rz;
    scene.add(m);
});

/* ---------- 7 bis. Le tableau en liège : RGPD et cybersécurité ---------- */
// Accroché au mur d'en face (z = 2.5). Le groupe est tourné d'un demi-tour pour regarder la pièce :
// dans le groupe, x va de gauche à droite pour le visiteur qui le regarde.
const murLiege = groupeObjet(9, 'RGPD & cyber');
murLiege.position.set(0, 1.5, 2.47);
murLiege.rotation.y = Math.PI;
const LARGEUR_LIEGE = 3.6;
const HAUTEUR_LIEGE = 1.5;
const texLiege = texture(1024, 428, (ctx, l, h) => {
    ctx.fillStyle = '#A9784A'; ctx.fillRect(0, 0, l, h);
    // Grain du liège : des milliers de petits points (toujours les mêmes grâce à une graine fixe)
    let graine = 3;
    const hasard = () => { graine = (graine * 9301 + 49297) % 233280; return graine / 233280; };
    for (let i = 0; i < 9000; i++) {
        ctx.fillStyle = hasard() < 0.5 ? 'rgba(80, 45, 20, 0.35)' : 'rgba(230, 190, 140, 0.3)';
        ctx.fillRect(hasard() * l, hasard() * h, 1 + hasard() * 3, 1 + hasard() * 3);
    }
});
const liege = new THREE.Mesh(new THREE.PlaneGeometry(LARGEUR_LIEGE, HAUTEUR_LIEGE), new THREE.MeshStandardMaterial({ map: texLiege, roughness: 1 }));
liege.position.z = 0.025;
murLiege.add(liege);
// Cadre en bois foncé autour du liège
const BOIS = '#4A2C17';
murLiege.add(boite(LARGEUR_LIEGE + 0.12, 0.06, 0.05, BOIS, 0, HAUTEUR_LIEGE / 2 + 0.03, 0.02));
murLiege.add(boite(LARGEUR_LIEGE + 0.12, 0.06, 0.05, BOIS, 0, -HAUTEUR_LIEGE / 2 - 0.03, 0.02));
murLiege.add(boite(0.06, HAUTEUR_LIEGE, 0.05, BOIS, -LARGEUR_LIEGE / 2 - 0.03, 0, 0.02));
murLiege.add(boite(0.06, HAUTEUR_LIEGE, 0.05, BOIS, LARGEUR_LIEGE / 2 + 0.03, 0, 0.02));
murLiege.add(boite(0.03, HAUTEUR_LIEGE, 0.04, BOIS, 0, 0, 0.03));   // séparation au milieu

// Étiquettes de titre (« RGPD », « CYBERSÉCURITÉ ») : une bande de papier épinglée
function bandeTitre(texte, couleurTexte, x, y, largeur) {
    const tex = texture(512, 96, (ctx, l, h) => {
        ctx.fillStyle = '#FBF8F2'; ctx.fillRect(0, 0, l, h);
        ctx.fillStyle = couleurTexte; ctx.font = `bold 56px ${FEUTRE}`; ctx.textAlign = 'center';
        ctx.fillText(texte, l / 2, 68);
    });
    const m = affiche(tex, largeur, largeur * 96 / 512, x, y, 0.035);
    m.rotation.z = (x < 0 ? -1 : 1) * 0.015;
    murLiege.add(m);
}
bandeTitre('RGPD', BLEU_PROFOND, -1.05, 0.6, 0.62);
bandeTitre('CYBERSÉCURITÉ', '#D0312D', 0.83, 0.6, 0.95);

// Un post-it dessiné : titre au feutre, mot-clé dessous, punaise rouge en haut
function texPostItMur(item) {
    return texture(256, 256, (ctx, l, h) => {
        ctx.fillStyle = item.couleur; ctx.fillRect(0, 0, l, h);
        ctx.fillStyle = 'rgba(0,0,0,0.07)'; ctx.fillRect(0, h - 14, l, 14);   // bas légèrement plus sombre
        // Punaise
        ctx.fillStyle = '#C62828'; ctx.beginPath(); ctx.arc(l / 2, 26, 13, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.arc(l / 2 - 4, 22, 4, 0, Math.PI * 2); ctx.fill();
        ctx.textAlign = 'center';
        ctx.fillStyle = '#1F2330';
        let taille = 44;
        ctx.font = `bold ${taille}px ${FEUTRE}`;
        while (ctx.measureText(item.titre).width > l - 26 && taille > 22) { taille -= 2; ctx.font = `bold ${taille}px ${FEUTRE}`; }
        ctx.fillText(item.titre, l / 2, 128);
        if (item.motCle) {
            ctx.fillStyle = '#4A4F66'; ctx.font = `26px ${FEUTRE}`;
            ctx.fillText(item.motCle, l / 2, 172);
        }
        ctx.strokeStyle = 'rgba(31,35,48,0.35)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(60, 205); ctx.lineTo(l - 60, 203); ctx.stroke();
    });
}
const postItsMur = [];
function poserPostIt(item, type, x, y, indice) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.34), new THREE.MeshStandardMaterial({ map: texPostItMur(item), roughness: 0.85 }));
    m.position.set(x, y, 0.04);
    m.rotation.z = ((indice * 37) % 7 - 3) * 0.012;   // un peu de travers, comme posé à la main
    m.userData = { postit: { item: item, type: type }, zRepos: 0.04 };
    m.castShadow = true;
    murLiege.add(m);
    postItsMur.push(m);
}
// RGPD : 3 colonnes à gauche ; cybersécurité : 4 colonnes à droite
murRgpd.forEach((item, i) => poserPostIt(item, 'rgpd', -1.5 + (i % 3) * 0.45, 0.3 - Math.floor(i / 3) * 0.38, i));
murCyber.forEach((item, i) => poserPostIt(item, 'cyber', 0.2 + (i % 4) * 0.42, 0.3 - Math.floor(i / 4) * 0.42, i + 3));
// Petite fiche imprimée en bas à droite : mes sources
const texSources = texture(512, 120, (ctx, l, h) => {
    ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, l, h);
    ctx.fillStyle = '#1B2550'; ctx.font = 'bold 26px Segoe UI, Arial'; ctx.fillText('Mes sources', 20, 38);
    ctx.fillStyle = '#4A4F66'; ctx.font = '22px Segoe UI, Arial';
    ctx.fillText('CNIL · ANSSI · cybermalveillance.gouv.fr', 20, 78);
});
const fiche = affiche(texSources, 0.9, 0.21, 0.83, -0.58, 0.035);
fiche.rotation.z = 0.02;
murLiege.add(fiche);

/* ---------- 8. Les cadres (images réglées dans config.js) ---------- */
const murCadres = groupeObjet(3, 'Mes cadres');
const chargeurImages = new THREE.TextureLoader();
// Bandeau en coin « BIENTÔT » pour une certification pas encore obtenue
function bandeauBientot(ctx, l) {
    ctx.save();
    ctx.translate(l - 70, 52);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#D0312D';
    ctx.fillRect(-110, -18, 220, 36);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 20px Segoe UI, Arial';
    ctx.textAlign = 'center';
    ctx.fillText('BIENTÔT', 0, 7);
    ctx.restore();
}
// Image de remplacement tant qu'il n'y a pas de fichier image
function texCadreVide(cadre) {
    return texture(400, 300, (ctx, l, h) => {
        ctx.fillStyle = '#FBF8F2'; ctx.fillRect(0, 0, l, h);
        ctx.strokeStyle = LAVANDE; ctx.lineWidth = 5; ctx.strokeRect(18, 18, l - 36, h - 36);
        ctx.textAlign = 'center';
        ctx.fillStyle = OR; ctx.font = 'bold 34px Georgia, serif'; ctx.fillText('★', l / 2, 88);
        ctx.fillStyle = BLEU_NUIT; ctx.font = 'bold 34px Georgia, serif'; ctx.fillText(cadre.titre, l / 2, 150);
        ctx.fillStyle = '#8A7FA8'; ctx.font = 'italic 24px Georgia, serif'; ctx.fillText(cadre.sousTitre || '', l / 2, 195);
        if (cadre.statut === 'bientôt') { bandeauBientot(ctx, l); }
    });
}
cadres.forEach((cadre, i) => {
    const x = -0.55 + i * 0.72;
    const y = 2.08 + (i % 2) * 0.04;          // léger décalage, comme accrochés à la main
    const matImage = new THREE.MeshStandardMaterial({ map: texCadreVide(cadre), roughness: 0.6 });
    if (cadre.image) {
        // On charge l'image ; si elle n'existe pas, on garde le cadre « à venir »
        chargeurImages.load(cadre.image, (tex) => {
            tex.colorSpace = THREE.SRGBColorSpace;
            matImage.map = tex;
            matImage.needsUpdate = true;
        });
    }
    const image = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.39), matImage);
    image.position.set(x, y, -2.455);
    image.userData = { cadre: i };
    murCadres.add(image);
    const baguette = boite(0.62, 0.49, 0.035, i % 2 ? ROSE_POUDRE : OR, x, y, -2.48, { metal: i % 2 ? 0 : 0.5, rugosite: 0.4 });
    baguette.userData = { cadre: i };
    murCadres.add(baguette);
});

/* ---------- 9. L'horloge (heure de Paris) ---------- */
const horlogeMurale = new THREE.Group();
horlogeMurale.position.set(2.35, 2.05, -2.46);
scene.add(horlogeMurale);
const texCadran = texture(512, 512, (ctx) => {
    ctx.fillStyle = BLANC_CASSE; ctx.beginPath(); ctx.arc(256, 256, 256, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = BLEU_NUIT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (let i = 0; i < 60; i++) {
        const a = (i / 60) * Math.PI * 2;
        const long = i % 5 === 0 ? 34 : 14;
        ctx.lineWidth = i % 5 === 0 ? 8 : 3;
        ctx.strokeStyle = BLEU_NUIT;
        ctx.beginPath();
        ctx.moveTo(256 + Math.sin(a) * 230, 256 - Math.cos(a) * 230);
        ctx.lineTo(256 + Math.sin(a) * (230 - long), 256 - Math.cos(a) * (230 - long));
        ctx.stroke();
    }
    ctx.font = 'bold 64px Segoe UI, Arial';
    [['12', 0], ['3', 3], ['6', 6], ['9', 9]].forEach(([t, hh]) => {
        const a = (hh / 12) * Math.PI * 2;
        ctx.fillText(t, 256 + Math.sin(a) * 160, 256 - Math.cos(a) * 160);
    });
    ctx.font = '22px Segoe UI, Arial'; ctx.fillStyle = '#8A7FA8';
    ctx.fillText('PARIS', 256, 340);
});
const cadran = new THREE.Mesh(new THREE.CircleGeometry(0.3, 48), new THREE.MeshStandardMaterial({ map: texCadran, roughness: 0.5 }));
cadran.position.z = 0.025;
horlogeMurale.add(cadran);
const contour = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.03, 16, 64), new THREE.MeshStandardMaterial({ color: BLEU_PROFOND, roughness: 0.4 }));
contour.position.z = 0.025;
horlogeMurale.add(contour);
const boitier = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.04, 48), new THREE.MeshStandardMaterial({ color: BLEU_PROFOND }));
boitier.rotation.x = Math.PI / 2;
horlogeMurale.add(boitier);
// Les aiguilles : la géométrie est décalée pour qu'elles tournent autour de leur base
function aiguille(longueur, largeur, couleur, z) {
    const g = new THREE.BoxGeometry(largeur, longueur, 0.008);
    g.translate(0, longueur / 2 - 0.03, 0);
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: couleur }));
    m.position.z = z;
    horlogeMurale.add(m);
    return m;
}
const aiguilleHeures = aiguille(0.17, 0.022, BLEU_NUIT, 0.035);
const aiguilleMinutes = aiguille(0.25, 0.014, BLEU_NUIT, 0.042);
const aiguilleSecondes = aiguille(0.27, 0.006, '#D0312D', 0.049);
const axe = new THREE.Mesh(new THREE.CircleGeometry(0.018, 20), new THREE.MeshStandardMaterial({ color: '#D0312D' }));
axe.position.z = 0.054;
horlogeMurale.add(axe);

// L'heure de Paris, quel que soit le pays du visiteur (Intl gère l'heure d'été / d'hiver)
const formatParis = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
const formatDateParis = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
function heureParis() {
    const parties = {};
    for (const p of formatParis.formatToParts(new Date())) { parties[p.type] = p.value; }
    return { h: Number(parties.hour), m: Number(parties.minute), s: Number(parties.second) };
}
function mettreAJourAiguilles() {
    const { h, m, s } = heureParis();
    // Une rotation négative autour de z = sens des aiguilles d'une montre
    aiguilleSecondes.rotation.z = -(s / 60) * Math.PI * 2;
    aiguilleMinutes.rotation.z = -((m + s / 60) / 60) * Math.PI * 2;
    aiguilleHeures.rotation.z = -(((h % 12) + m / 60) / 12) * Math.PI * 2;
}

/* ---------- 10. Le bureau ---------- */
const BUREAU_X = 0.5;
const BUREAU_Z = -2.05;
// Plateau beige crème, piètement et caisson bleu nuit
scene.add(boite(2.8, 0.05, 0.8, BEIGE, BUREAU_X, 0.76, BUREAU_Z, { rugosite: 0.6 }));
scene.add(boite(0.05, 0.74, 0.7, BLEU_NUIT, BUREAU_X - 1.35, 0.37, BUREAU_Z));
scene.add(boite(0.55, 0.62, 0.7, BLEU_NUIT, BUREAU_X + 1.05, 0.33, BUREAU_Z));
for (const y of [0.5, 0.25]) {
    scene.add(boite(0.5, 0.2, 0.01, BLEU_PROFOND, BUREAU_X + 1.05, y, BUREAU_Z + 0.355));
    scene.add(boite(0.12, 0.015, 0.02, OR, BUREAU_X + 1.05, y + 0.04, BUREAU_Z + 0.365, { metal: 0.7 }));
}
// Ruban LED lavande derrière le bureau (lumière indirecte)
const matLED = new THREE.MeshStandardMaterial({ color: '#E6DEFF', emissive: '#B9A6FF', emissiveIntensity: 2 });
const led = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.015, 0.015), matLED);
led.position.set(BUREAU_X, 0.79, -2.44);
scene.add(led);

// --- 1. Les 3 écrans ---
const ecrans = groupeObjet(1, 'Mes projets');
function texEcran(titre, lignes) {
    return texture(640, 380, (ctx, l, h) => {
        ctx.fillStyle = '#141A33'; ctx.fillRect(0, 0, l, h);
        ctx.fillStyle = '#1F2747'; ctx.fillRect(0, 0, l, 34);
        ['#FF6B6B', '#FFD166', '#06D6A0'].forEach((c, i) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(20 + i * 22, 17, 6, 0, Math.PI * 2); ctx.fill(); });
        ctx.fillStyle = '#AAB3D9'; ctx.font = '18px Consolas, monospace'; ctx.fillText(titre, 100, 23);
        const couleurs = ['#C3A6FF', '#7FDBCA', '#FFCB6B', '#F78CAC', '#82AAFF'];
        ctx.font = '21px Consolas, monospace';
        lignes.forEach((t, i) => { ctx.fillStyle = couleurs[i % couleurs.length]; ctx.fillText(t, 24, 72 + i * 30); });
        ctx.fillStyle = '#2A3566'; ctx.fillRect(0, h - 28, l, 28);
        ctx.fillStyle = '#E8E6FF'; ctx.font = '15px Consolas, monospace'; ctx.fillText('main ✓  0 erreur', 14, h - 9);
    });
}
function ecran(x, rotation, tex) {
    const e = new THREE.Group();
    e.add(boite(0.74, 0.46, 0.03, '#11152A', 0, 0.4, 0, { rugosite: 0.4 }));
    e.add(affiche(tex, 0.7, 0.42, 0, 0.4, 0.016, 0, true));
    e.add(boite(0.05, 0.18, 0.05, '#B9BCC8', 0, 0.09, -0.04, { metal: 0.6, rugosite: 0.3 }));
    e.add(boite(0.24, 0.015, 0.18, '#B9BCC8', 0, 0.008, -0.03, { metal: 0.6, rugosite: 0.3 }));
    e.position.set(x, 0.785, BUREAU_Z - 0.18);
    e.rotation.y = rotation;
    ecrans.add(e);
}
ecran(BUREAU_X - 0.78, 0.3, texEcran('projets-bts.php', ['class GSB {', '  // AppliFrais', '  public function fiches()', '}', '// Chocolatein : sécurité', '$req = $pdo->prepare(...);', '$req->execute([$id]);']));
ecran(BUREAU_X, 0, texEcran('am-support.js', ['// AM Support — IA support', 'const question = lire();', 'const doc = chercher(question);', 'const reponse = ia(doc);', 'verifier(reponse); // !', 'afficher(reponse);', '// Banc d\'essai IA : à venir']));
ecran(BUREAU_X + 0.78, -0.3, texEcran('terminal', ['$ git status', 'On branch main', '$ git add .', '$ git commit -m "chambre 3D"', '$ git push origin main', '✓ portfolio en ligne', '$ _']));
// Clavier, souris, tapis de souris
ecrans.add(boite(0.48, 0.018, 0.15, BLANC_CASSE, BUREAU_X, 0.795, BUREAU_Z + 0.2, { rugosite: 0.5 }));
ecrans.add(boite(0.07, 0.022, 0.1, BLANC_CASSE, BUREAU_X + 0.36, 0.796, BUREAU_Z + 0.2, { rugosite: 0.5 }));
ecrans.add(boite(0.3, 0.004, 0.24, BLEU_PROFOND, BUREAU_X + 0.36, 0.787, BUREAU_Z + 0.2));
// Ordinateur portable ouvert (petit tableau de bord à l'écran)
const texPortable = texture(400, 260, (ctx, l, h) => {
    ctx.fillStyle = '#F4F2FA'; ctx.fillRect(0, 0, l, h);
    ctx.fillStyle = BLEU_NUIT; ctx.fillRect(0, 0, 70, h);
    ctx.font = 'bold 20px Segoe UI, Arial'; ctx.fillText('Tableau de bord', 88, 32);
    [62, 108, 86, 140, 120, 168].forEach((v, i) => { ctx.fillStyle = i === 5 ? '#D0312D' : VIOLET_PASTEL; ctx.fillRect(96 + i * 46, 230 - v, 30, v); });
});
const portable = new THREE.Group();
portable.add(boite(0.34, 0.012, 0.24, '#C4C7D4', 0, 0, 0, { metal: 0.6, rugosite: 0.3 }));
const charniere = new THREE.Group();
charniere.position.set(0, 0.006, -0.12);
charniere.rotation.x = -0.25;
charniere.add(boite(0.34, 0.22, 0.01, '#C4C7D4', 0, 0.11, 0, { metal: 0.6, rugosite: 0.3 }));
charniere.add(affiche(texPortable, 0.31, 0.19, 0, 0.115, 0.006, 0, true));
portable.add(charniere);
portable.position.set(BUREAU_X + 0.95, 0.791, BUREAU_Z + 0.12);
portable.rotation.y = -0.35;
ecrans.add(portable);

// --- 6. L'enveloppe (contact) dans une corbeille à courrier ---
const enveloppe = groupeObjet(6, 'Me contacter');
enveloppe.add(boite(0.36, 0.03, 0.26, BLEU_PROFOND, BUREAU_X - 1.0, 0.8, BUREAU_Z + 0.17));
const texEnveloppe = texture(320, 220, (ctx, l, h) => {
    ctx.fillStyle = '#FBF4EC'; ctx.fillRect(0, 0, l, h);
    ctx.strokeStyle = '#E0D2C2'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(l / 2, h * 0.55); ctx.lineTo(l, 0); ctx.stroke();
    ctx.fillStyle = '#D0312D'; ctx.beginPath(); ctx.arc(l / 2, h * 0.55, 24, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#FFFFFF'; ctx.font = 'bold 26px Arial'; ctx.textAlign = 'center'; ctx.fillText('@', l / 2, h * 0.55 + 9);
    ctx.fillStyle = '#1B2550'; ctx.font = `italic 26px ${FEUTRE}`; ctx.fillText('Let\'s connect', l / 2, h - 22);
});
const papierEnveloppe = affiche(texEnveloppe, 0.3, 0.2, BUREAU_X - 1.0, 0.818, BUREAU_Z + 0.17);
papierEnveloppe.rotation.x = -Math.PI / 2;
enveloppe.add(papierEnveloppe);

// --- 5. Le porte-documents du CV ---
const cv = groupeObjet(5, 'Mon CV');
cv.add(boite(0.26, 0.34, 0.06, ROSE_POUDRE, BUREAU_X + 1.25, 0.955, BUREAU_Z - 0.2, { rugosite: 0.6 }));
const texCv = texture(160, 160, (ctx, l) => {
    ctx.fillStyle = BLANC_CASSE; ctx.fillRect(0, 0, l, l);
    ctx.fillStyle = BLEU_NUIT; ctx.font = 'bold 60px Georgia, serif'; ctx.textAlign = 'center'; ctx.fillText('CV', l / 2, 84);
    ctx.font = 'bold 24px Arial'; ctx.fillStyle = '#D0312D'; ctx.fillText('FR · EN', l / 2, 126);
});
cv.add(affiche(texCv, 0.16, 0.16, BUREAU_X + 1.25, 0.98, BUREAU_Z - 0.169));

// Lampe de bureau design (bras doré incliné, abat-jour conique bleu nuit)
const lampe = new THREE.Group();
lampe.add(cylindre(0.08, 0.09, 0.02, BLEU_NUIT, 0, 0.01, 0));
const bras1 = cylindre(0.012, 0.012, 0.36, OR, 0, 0.18, 0, { metal: 0.7, rugosite: 0.3 });
bras1.rotation.z = 0.25;
lampe.add(bras1);
const bras2 = cylindre(0.012, 0.012, 0.28, OR, 0.06, 0.42, 0, { metal: 0.7, rugosite: 0.3 });
bras2.rotation.z = -0.9;
lampe.add(bras2);
const abatJour = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.14, 24, 1, true), new THREE.MeshStandardMaterial({ color: BLEU_NUIT, side: THREE.DoubleSide, roughness: 0.4 }));
abatJour.position.set(0.19, 0.5, 0);
abatJour.rotation.z = 0.6;
lampe.add(abatJour);
const ampouleLampe = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 12), new THREE.MeshStandardMaterial({ color: '#FFF4D6', emissive: '#FFD9A0', emissiveIntensity: 2 }));
ampouleLampe.position.set(0.21, 0.46, 0);
lampe.add(ampouleLampe);
lampe.position.set(BUREAU_X - 1.2, 0.785, BUREAU_Z - 0.2);
scene.add(lampe);

// Petits objets personnels : mug rose poudré, pot à crayons, carnet, vase avec une fleur
scene.add(cylindre(0.045, 0.04, 0.1, ROSE_POUDRE, BUREAU_X - 0.45, 0.835, BUREAU_Z + 0.22));
scene.add(cylindre(0.035, 0.035, 0.11, BLEU_PROFOND, BUREAU_X - 0.62, 0.84, BUREAU_Z - 0.05));
for (const [dx, c] of [[-0.01, '#D0312D'], [0.012, OR], [0, LAVANDE]]) {
    scene.add(cylindre(0.004, 0.004, 0.16, c, BUREAU_X - 0.62 + dx, 0.9, BUREAU_Z - 0.05 + dx));
}
scene.add(boite(0.15, 0.012, 0.21, LAVANDE, BUREAU_X + 0.62, 0.791, BUREAU_Z + 0.22));    // carnet
scene.add(cylindre(0.03, 0.04, 0.12, BLANC_CASSE, BUREAU_X + 1.28, 0.845, BUREAU_Z + 0.22)); // vase
const fleur = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 12), new THREE.MeshStandardMaterial({ color: '#E58FB0' }));
fleur.position.set(BUREAU_X + 1.28, 0.97, BUREAU_Z + 0.22);
scene.add(fleur);

// Chaise de bureau bleu nuit (pied étoile)
const chaise = new THREE.Group();
chaise.add(boite(0.5, 0.08, 0.48, BLEU_NUIT, 0, 0.48, 0, { rugosite: 0.7 }));
chaise.add(boite(0.48, 0.55, 0.07, BLEU_NUIT, 0, 0.8, 0.24, { rugosite: 0.7 }));
chaise.add(cylindre(0.03, 0.03, 0.36, '#2B2F45', 0, 0.26, 0));
for (let i = 0; i < 5; i++) {
    const pied = boite(0.3, 0.025, 0.04, '#2B2F45', 0, 0.06, 0);
    pied.rotation.y = (i / 5) * Math.PI * 2;
    pied.translateX(0.15);
    chaise.add(pied);
}
chaise.position.set(BUREAU_X, 0, BUREAU_Z + 0.75);
chaise.rotation.y = 0.15;
scene.add(chaise);

// Plante (coin du fond à droite)
scene.add(cylindre(0.22, 0.17, 0.42, '#C8664A', 2.6, 0.21, -2.1));
for (let i = 0; i < 9; i++) {
    const feuille = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.75, 6), new THREE.MeshStandardMaterial({ color: i % 2 ? '#3E8E67' : '#2F7355', roughness: 0.8 }));
    feuille.position.set(2.6, 0.75, -2.1);
    feuille.rotation.set(Math.sin(i * 2.1) * 0.6, 0, Math.cos(i * 2.1) * 0.6);
    feuille.castShadow = true;
    scene.add(feuille);
}

/* ---------- 11. Le balcon (mur de droite) ---------- */
function texCiel(nuitCiel) {
    return texture(1024, 512, (ctx, l, h) => {
        const degrade = ctx.createLinearGradient(0, 0, 0, h);
        degrade.addColorStop(0, nuitCiel ? '#070B24' : '#7FB8FF');
        degrade.addColorStop(0.75, nuitCiel ? '#3A2466' : '#FFE3F0');
        degrade.addColorStop(1, nuitCiel ? '#5B3A75' : '#FFF1E6');
        ctx.fillStyle = degrade; ctx.fillRect(0, 0, l, h);
        if (nuitCiel) {
            ctx.fillStyle = '#FFFFFF';
            for (let i = 0; i < 160; i++) { ctx.globalAlpha = 0.3 + Math.random() * 0.7; ctx.fillRect(Math.random() * l, Math.random() * h * 0.6, 2, 2); }
            ctx.globalAlpha = 1;
            ctx.fillStyle = '#FFF6D8'; ctx.beginPath(); ctx.arc(470, 110, 40, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#0A0F2E'; ctx.beginPath(); ctx.arc(490, 97, 37, 0, Math.PI * 2); ctx.fill();
        } else {
            ctx.fillStyle = '#FFF3A8'; ctx.beginPath(); ctx.arc(470, 110, 40, 0, Math.PI * 2); ctx.fill();
        }
        // Immeubles : une petite suite de nombres « au hasard » mais identique le jour et la nuit
        let graine = 7;
        const hasard = () => { graine = (graine * 9301 + 49297) % 233280; return graine / 233280; };
        for (let x = 0; x < l; x += 40 + hasard() * 30) {
            const hi = 60 + hasard() * 140;
            const li = 30 + hasard() * 40;
            ctx.fillStyle = nuitCiel ? '#140B26' : '#B9A7C9';
            ctx.fillRect(x, h - hi, li, hi);
            if (nuitCiel) {
                ctx.fillStyle = '#FFD27A';
                for (let fy = h - hi + 8; fy < h - 8; fy += 14) { for (let fx = x + 5; fx < x + li - 6; fx += 10) { if (hasard() < 0.3) { ctx.fillRect(fx, fy, 4, 6); } } }
            }
        }
    });
}
const texCielNuit = texCiel(true);
const texCielJour = texCiel(false);
const ciel = affiche(texCielNuit, 30, 15, 13, 3, -0.5, -Math.PI / 2, true);
scene.add(ciel);

const balcon = groupeObjet(7, 'Le balcon');
balcon.add(boite(1.4, 0.1, 1.9, '#CFC3D6', 3.7, -0.05, -0.5));                           // dalle
balcon.add(boite(0.05, 0.05, 1.9, OR, 4.38, 1.0, -0.5, { metal: 0.6 }));                 // main courante
balcon.add(boite(1.4, 0.05, 0.05, OR, 3.7, 1.0, -1.43, { metal: 0.6 }));
balcon.add(boite(1.4, 0.05, 0.05, OR, 3.7, 1.0, 0.43, { metal: 0.6 }));
for (let i = 0; i <= 12; i++) { balcon.add(boite(0.02, 1.0, 0.02, OR, 4.38, 0.5, -1.43 + i * 0.155, { metal: 0.6 })); }
for (let i = 1; i <= 8; i++) {
    balcon.add(boite(0.02, 1.0, 0.02, OR, 3.0 + i * 0.16, 0.5, -1.43, { metal: 0.6 }));
    balcon.add(boite(0.02, 1.0, 0.02, OR, 3.0 + i * 0.16, 0.5, 0.43, { metal: 0.6 }));
}
for (const z of [-1.2, 0.2]) {
    balcon.add(cylindre(0.14, 0.1, 0.26, '#C8664A', 4.15, 0.13, z));
    const buisson = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 16), new THREE.MeshStandardMaterial({ color: '#3E8E67' }));
    buisson.position.set(4.15, 0.42, z);
    balcon.add(buisson);
}
// Porte-fenêtre : cadre blanc, vitre presque transparente
balcon.add(boite(0.1, 0.08, 1.7, BLANC_CASSE, 3, 2.2, -0.5));
balcon.add(boite(0.1, 2.2, 0.08, BLANC_CASSE, 3, 1.1, -1.3));
balcon.add(boite(0.1, 2.2, 0.08, BLANC_CASSE, 3, 1.1, 0.3));
balcon.add(boite(0.08, 2.2, 0.05, BLANC_CASSE, 3, 1.1, -0.5));
balcon.add(boite(0.08, 0.04, 1.6, BLANC_CASSE, 3, 1.4, -0.5));
const vitre = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 2.15), new THREE.MeshStandardMaterial({ color: '#CFE8FF', transparent: true, opacity: 0.1, roughness: 0.05 }));
vitre.position.set(3, 1.1, -0.5);
vitre.rotation.y = -Math.PI / 2;
balcon.add(vitre);
// Voilages lavande et tringle dorée
scene.add(boite(0.05, 2.35, 0.3, LAVANDE, 2.94, 1.2, -1.5, { rugosite: 1 }));
scene.add(boite(0.05, 2.35, 0.3, LAVANDE, 2.94, 1.2, 0.5, { rugosite: 1 }));
scene.add(boite(0.03, 0.03, 2.3, OR, 2.92, 2.42, -0.5, { metal: 0.7 }));

/* ---------- 12. Les lumières ---------- */
const ambiance = new THREE.HemisphereLight('#FFF0F6', '#D9BE9C', 1.4);
scene.add(ambiance);
const lune = new THREE.DirectionalLight('#9FB4FF', 0.4);   // la lune (le soleil le jour) entre par le balcon
lune.position.set(9, 5, -0.5);
lune.castShadow = true;
lune.shadow.mapSize.set(1024, 1024);
Object.assign(lune.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5 });
scene.add(lune);
const lumiereLampe = new THREE.PointLight('#FFD9A0', 2.5, 3);        // lampe de bureau (chaude)
lumiereLampe.position.set(BUREAU_X - 1.0, 1.15, BUREAU_Z - 0.15);
scene.add(lumiereLampe);
const lumiereLED = new THREE.PointLight('#B9A6FF', 2.5, 2.6);         // ruban LED lavande
lumiereLED.position.set(BUREAU_X, 1.0, -2.3);
scene.add(lumiereLED);
const lumiereEcrans = new THREE.PointLight('#7FA8FF', 1.5, 2.2);      // lueur des écrans
lumiereEcrans.position.set(BUREAU_X, 1.25, BUREAU_Z + 0.3);
scene.add(lumiereEcrans);
const lumierePlafond = new THREE.PointLight('#E9E2FF', 1.2, 6);       // panneaux du plafond
lumierePlafond.position.set(0, 2.6, 0);
scene.add(lumierePlafond);
const lumiereLiege = new THREE.SpotLight('#FFE9CC', 6, 4, 0.9, 0.6, 1.2);   // éclaire le tableau en liège
lumiereLiege.position.set(0, 2.7, 1.4);
lumiereLiege.target.position.set(0, 1.4, 2.5);
scene.add(lumiereLiege, lumiereLiege.target);
const lumiereCouloir = new THREE.PointLight('#FFE6C7', 0.6, 3);
lumiereCouloir.position.set(-4.6, 2.0, 1.3);
scene.add(lumiereCouloir);

let nuit = true;
function definirAmbiance(estNuit) {
    nuit = estNuit;
    ciel.material.map = nuit ? texCielNuit : texCielJour;
    ambiance.color.set(nuit ? '#6E64A8' : '#FFF6FA');
    ambiance.intensity = nuit ? 0.55 : 1.6;
    lune.color.set(nuit ? '#9FB4FF' : '#FFF4E0');
    lune.intensity = nuit ? 0.45 : 2.2;
    lumiereLampe.intensity = nuit ? 3 : 0.8;
    lumiereLED.intensity = nuit ? 3 : 1;
    lumiereEcrans.intensity = nuit ? 1.8 : 0.4;
    lumierePlafond.intensity = nuit ? 0.8 : 1.8;
    matPanneauLumineux.emissiveIntensity = nuit ? 0.35 : 1;
    scene.background.set(nuit ? '#0E1330' : '#BFD8FF');
}
definirAmbiance(true);

/* ---------- 13. Étiquettes, barre de navigation, infobulle ---------- */
// Pour chaque objet : où poser l'étiquette, et où se placer (debout, à hauteur des yeux) pour le regarder
const objets = {
    1: { point: [BUREAU_X, 1.55, BUREAU_Z - 0.2], vue: { camera: [BUREAU_X, 1.55, -0.6], cible: [BUREAU_X, 1.1, -2.3] } },
    2: { point: [-2.9, 2.42, -0.9], vue: { camera: [-1.0, HAUTEUR_YEUX, -0.9], cible: [-3, 1.55, -0.9] } },
    3: { point: [0.53, 2.48, -2.45], vue: { camera: [0.53, HAUTEUR_YEUX, -0.3], cible: [0.53, 1.95, -2.5] } },
    4: { point: [BIB_X, 2.3, BIB_Z], vue: { camera: [-1.6, HAUTEUR_YEUX, -0.6], cible: [BIB_X, 1.1, -2.3] } },
    5: { point: [BUREAU_X + 1.25, 1.3, BUREAU_Z - 0.2], vue: { camera: [1.55, 1.55, -1.05], cible: [BUREAU_X + 1.25, 0.95, BUREAU_Z - 0.2] } },
    6: { point: [BUREAU_X - 1.0, 1.05, BUREAU_Z + 0.17], vue: { camera: [-0.55, 1.55, -1.05], cible: [BUREAU_X - 1.0, 0.8, BUREAU_Z + 0.1] } },
    7: { point: [2.95, 1.95, -0.5], vue: { camera: [0.8, HAUTEUR_YEUX, -0.5], cible: [5, 1.4, -0.5] } },
    8: { point: [-1.35, 1.95, -2.45], vue: { camera: [-1.25, HAUTEUR_YEUX, -1.0], cible: [-1.3, 1.45, -2.5] } },
    9: { point: [0, 2.4, 2.45], vue: { camera: [0, HAUTEUR_YEUX, 0.35], cible: [0, 1.45, 2.5] } }
};
// Le point de départ : debout dans le coin de la pièce, comme en entrant
const VUES = {
    centre: { camera: [2.2, HAUTEUR_YEUX, 2.0], cible: [-0.6, 1.3, -1.4] },
    gauche: { camera: [1.2, HAUTEUR_YEUX, 1.4], cible: [-3, 1.4, -0.6] },
    droite: { camera: [-1.2, HAUTEUR_YEUX, 1.2], cible: [3, 1.3, -0.5] }
};

// Une étiquette par objet : un point lumineux + une pastille « numéro + nom »
for (const groupe of objetsCliquables) {
    const n = groupe.userData.objet;
    const bouton = document.createElement('button');
    bouton.type = 'button';
    bouton.className = 'objet cache-3d';
    bouton.innerHTML = '<i></i><b>' + n + '</b><span>' + groupe.userData.nom + '</span>';
    bouton.addEventListener('click', () => window.ouvrirObjet && window.ouvrirObjet(n));
    calqueEtiquettes.appendChild(bouton);
    objets[n].bouton = bouton;
    objets[n].point3d = new THREE.Vector3(...objets[n].point);
}

// Barre de navigation en bas (visite guidée + accès direct à chaque objet)
const barre = document.createElement('nav');
barre.className = 'barre-3d';
barre.setAttribute('aria-label', 'Objets de la chambre');
const boutonVisite = document.createElement('button');
boutonVisite.type = 'button';
boutonVisite.className = 'visite';
boutonVisite.textContent = 'Visite →';
boutonVisite.addEventListener('click', () => window.ouvrirObjet && window.ouvrirObjet(1));
barre.appendChild(boutonVisite);
const boutonSortir = document.createElement('button');
boutonSortir.type = 'button';
boutonSortir.className = 'sortir';
boutonSortir.textContent = '↩ Sortir';
boutonSortir.title = 'Ressortir de la chambre';
boutonSortir.addEventListener('click', () => sortir());
barre.appendChild(boutonSortir);
const boutonDepart = document.createElement('button');
boutonDepart.type = 'button';
boutonDepart.className = 'depart';
boutonDepart.textContent = '⌂ Départ';
boutonDepart.title = 'Retour au point de départ';
boutonDepart.addEventListener('click', () => allerVers(VUES.centre));
barre.appendChild(boutonDepart);
Object.keys(objets).sort().forEach((n) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.innerHTML = '<b>' + n + '</b>' + objetsCliquables.find((g) => g.userData.objet === Number(n)).userData.nom;
    b.addEventListener('click', () => window.ouvrirObjet && window.ouvrirObjet(Number(n)));
    barre.appendChild(b);
});
barre.hidden = true;
conteneur.appendChild(barre);

// En haut à gauche : mon nom et l'heure de Paris
const bandeau = document.createElement('div');
bandeau.className = 'bandeau-3d';
bandeau.innerHTML = '<span>Manel Laleg</span><span class="heure-3d">☾ --:--</span>';
conteneur.appendChild(bandeau);
bandeau.hidden = true;   // affiché une fois dans la chambre
const heureBandeau = bandeau.querySelector('.heure-3d');

// Infobulle de l'horloge
const infobulle = document.createElement('div');
infobulle.className = 'infobulle-3d';
infobulle.hidden = true;
conteneur.appendChild(infobulle);
function remplirInfobulle() {
    const { h, m, s } = heureParis();
    const deux = (v) => String(v).padStart(2, '0');
    infobulle.innerHTML = '';
    const lignes = [
        ['strong', deux(h) + ':' + deux(m) + ':' + deux(s)],
        ['span', formatDateParis.format(new Date())],
        ['small', 'Fuseau horaire : Europe/Paris']
    ];
    for (const [balise, texte] of lignes) {
        const el = document.createElement(balise);
        el.textContent = texte;
        infobulle.appendChild(el);
    }
}

// Bouton « Ouvrir la porte »
const boutonEntrer = document.createElement('button');
boutonEntrer.type = 'button';
boutonEntrer.className = 'entrer';
boutonEntrer.textContent = 'Ouvrir la porte →';
boutonEntrer.addEventListener('click', () => entrer());
conteneur.appendChild(boutonEntrer);

const projete = new THREE.Vector3();
function placerEtiquettes() {
    const largeur = conteneur.clientWidth;
    const hauteur = conteneur.clientHeight;
    for (const n in objets) {
        const o = objets[n];
        if (!dansLaChambre) { o.bouton.classList.add('cache-3d'); continue; }
        projete.copy(o.point3d).project(camera);   // point 3D → coordonnées d'écran (-1 à 1)
        const derriere = projete.z > 1;
        const x = (projete.x + 1) / 2 * largeur;
        const y = (1 - projete.y) / 2 * hauteur;
        const horsCadre = x < 0 || x > largeur || y < 0 || y > hauteur;
        o.bouton.classList.toggle('cache-3d', derriere || horsCadre);
        o.bouton.style.transform = 'translate(' + x + 'px, ' + y + 'px)';
    }
}

/* ---------- 14. Souris : survol et clic (Raycaster) ---------- */
const rayon = new THREE.Raycaster();
const souris = new THREE.Vector2();
let depart = null;
let livreSurvole = null;

function viserSouris(evenement) {
    const rect = rendu.domElement.getBoundingClientRect();
    souris.x = ((evenement.clientX - rect.left) / rect.width) * 2 - 1;
    souris.y = -((evenement.clientY - rect.top) / rect.height) * 2 + 1;
    rayon.setFromCamera(souris, camera);
}
// Que touche le rayon ? (le premier objet rencontré)
function analyser(evenement) {
    viserSouris(evenement);
    if (!dansLaChambre) {
        return { porte: rayon.intersectObject(pivotPorte, true).length > 0 };
    }
    const touches = rayon.intersectObjects([...objetsCliquables, horlogeMurale, pivotPorte], true);
    if (!touches.length) { return {}; }
    let element = touches[0].object;
    const resultat = {};
    if (element.userData.livre !== undefined) { resultat.livre = element.userData.livre; }
    if (element.userData.cadre !== undefined) { resultat.cadre = element.userData.cadre; }
    if (element.userData.postit) { resultat.postit = element.userData.postit; }
    while (element) {
        if (element === horlogeMurale) { resultat.horloge = true; break; }
        if (element === pivotPorte) { resultat.porte = true; break; }
        if (element.userData.objet !== undefined) { resultat.objet = element.userData.objet; break; }
        element = element.parent;
    }
    return resultat;
}

function survolerLivre(indice) {
    if (livreSurvole === indice) { return; }
    if (livreSurvole !== null) {   // l'ancien livre reprend sa place
        const ancien = livresMailles[livreSurvole];
        ancien.position.z = ancien.userData.zRepos;
        ancien.material.forEach((m) => m.emissive.set('#000000'));
    }
    livreSurvole = indice;
    if (indice !== null) {         // le livre survolé ressort et s'illumine
        const livre = livresMailles[indice];
        livre.position.z = livre.userData.zRepos + 0.07;
        livre.material.forEach((m) => m.emissive.set('#3A2A55'));
    }
}

// Glisser = tourner la tête (comme si on attrapait la pièce) ; clic sans glisser = ouvrir l'objet
let glisse = false;
rendu.domElement.addEventListener('pointerdown', (e) => {
    depart = { x: e.clientX, y: e.clientY, lacet: lacet, tangage: tangage };
    glisse = false;
});
rendu.domElement.addEventListener('pointerup', (e) => {
    if (!depart) { return; }
    const aBouge = glisse;
    depart = null;
    if (aBouge) { return; }   // c'était un glissement pour regarder autour
    const r = analyser(e);
    if (!dansLaChambre) { if (r.porte) { entrer(); } return; }
    if (r.porte) { sortir(); return; }
    if (r.livre !== undefined) { ouvrirLivre(r.livre); return; }
    if (r.cadre !== undefined) { ouvrirCadre(r.cadre); return; }
    if (r.postit) { if (window.ouvrirFichePostIt) { window.ouvrirFichePostIt(r.postit.item, r.postit.type); } return; }
    if (r.objet && window.ouvrirObjet) { window.ouvrirObjet(r.objet); }
});
rendu.domElement.addEventListener('pointermove', (e) => {
    if (depart) {
        const dx = e.clientX - depart.x;
        const dy = e.clientY - depart.y;
        if (Math.abs(dx) + Math.abs(dy) > 6) { glisse = true; }
        if (glisse && dansLaChambre && !animation) {
            lacet = depart.lacet + dx * 0.005;
            tangage = THREE.MathUtils.clamp(depart.tangage + dy * 0.005, -1.1, 1.1);
            appliquerRegard();
        }
        return;
    }
    const r = analyser(e);
    if (!dansLaChambre) { rendu.domElement.style.cursor = r.porte ? 'pointer' : ''; return; }
    rendu.domElement.style.cursor = (r.porte || r.objet || r.livre !== undefined || r.cadre !== undefined || r.postit) ? 'pointer' : '';
    survolerLivre(r.livre !== undefined ? r.livre : null);
    survolerPostIt(r.postit ? postItsMur.find((m) => m.userData.postit === r.postit) : null);
    for (const k in objets) { objets[k].bouton.classList.toggle('survol', Number(k) === r.objet); }
    // Infobulle de l'horloge, qui suit la souris
    infobulle.hidden = !r.horloge;
    if (r.horloge) {
        const rect = conteneur.getBoundingClientRect();
        infobulle.style.left = Math.min(e.clientX - rect.left + 16, rect.width - 230) + 'px';
        infobulle.style.top = (e.clientY - rect.top + 16) + 'px';
        remplirInfobulle();
    }
});
// Molette : zoom raisonnable (on change le champ de vision, on ne se déplace pas)
rendu.domElement.addEventListener('wheel', (e) => {
    if (!dansLaChambre) { return; }
    e.preventDefault();
    facteurZoom = THREE.MathUtils.clamp(facteurZoom - e.deltaY * 0.001, 0.7, 1.25);
    redimensionner();
}, { passive: false });
rendu.domElement.addEventListener('pointerleave', () => { infobulle.hidden = true; survolerLivre(null); survolerPostIt(null); });
// Le post-it survolé se soulève un peu
let postItSurvole = null;
function survolerPostIt(maille) {
    if (postItSurvole === maille) { return; }
    if (postItSurvole) { postItSurvole.scale.setScalar(1); postItSurvole.position.z = postItSurvole.userData.zRepos; }
    postItSurvole = maille;
    if (maille) { maille.scale.setScalar(1.1); maille.position.z = maille.userData.zRepos + 0.02; }
}

// Fiche d'un livre et image d'un cadre : affichées dans la fenêtre de main.js
function ouvrirLivre(i) {
    if (window.ouvrirFicheLivre) { window.ouvrirFicheLivre(livres[i]); }
}
function ouvrirCadre(i) {
    if (window.ouvrirImage) { window.ouvrirImage(cadres[i]); }
}

/* ---------- 15. Caméra : déplacements et entrée ---------- */
let animation = null;
function allerVers(vue, duree = 1100, ensuite = null) {
    animation = {
        debut: performance.now(),
        duree: duree,
        depuisCamera: camera.position.clone(),
        depuisCible: camera.getWorldDirection(new THREE.Vector3()).multiplyScalar(2).add(camera.position),
        versCamera: new THREE.Vector3(...vue.camera),
        versCible: new THREE.Vector3(...vue.cible),
        ensuite: ensuite
    };
}
function adoucir(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

let dansLaChambre = false;
let animPorte = null;          // { de, a, debut, duree } : angle de la porte en degrés
let entreeEnCours = false;
function bougerPorte(versAngle) {
    animPorte = { de: THREE.MathUtils.radToDeg(pivotPorte.rotation.y), a: versAngle, debut: performance.now(), duree: 1200 };
}
const ENTREE = { camera: [-5.9, 1.3, 1.3], cible: [-3, 1.2, 1.3] };   // devant la porte, dans le couloir
function afficherInterfaceChambre(visible) {
    barre.hidden = !visible;
    bandeau.hidden = !visible;
    pave.hidden = !visible;
    conteneur.classList.toggle('dans-la-chambre', visible);
}
function entrer(puis = null) {
    if (dansLaChambre) { if (puis) { puis(); } return; }
    if (entreeEnCours) { return; }
    entreeEnCours = true;
    boutonEntrer.hidden = true;
    bougerPorte(-100);
    // 1) on passe la porte, 2) on se place dans le coin de la chambre
    setTimeout(() => {
        allerVers({ camera: [-2.0, HAUTEUR_YEUX, 1.3], cible: [0, 1.4, 0] }, 1300, () => {
            allerVers(VUES.centre, 1300, () => {
                dansLaChambre = true;
                entreeEnCours = false;
                afficherInterfaceChambre(true);
                montrerTutoriel();
                if (puis) { puis(); }
            });
        });
    }, 600);
}
// Ressortir : on revient à la porte, on passe dans le couloir, la porte se referme
function sortir() {
    if (!dansLaChambre || entreeEnCours) { return; }
    entreeEnCours = true;
    dansLaChambre = false;
    afficherInterfaceChambre(false);
    infobulle.hidden = true;
    for (const k in touches) { touches[k] = false; }
    allerVers({ camera: [-2.0, HAUTEUR_YEUX, 1.3], cible: [-4, 1.4, 1.3] }, 1300, () => {
        allerVers({ camera: [-4.6, 1.5, 1.3], cible: [-6, 1.4, 1.3] }, 1200, () => {
            bougerPorte(0);
            allerVers(ENTREE, 1400, () => {
                entreeEnCours = false;
                boutonEntrer.hidden = false;
            });
        });
    });
}

// Fonctions utilisées par main.js (boutons, fenêtres, clavier)
window.chambre = {
    viser: (n) => { if (objets[n]) { entrer(() => allerVers(objets[n].vue)); } },
    regarder: (direction) => { if (VUES[direction]) { entrer(() => allerVers(VUES[direction])); } },
    basculerAmbiance: () => { definirAmbiance(!nuit); return nuit; },
    entrer: () => entrer(),
    sortir: () => sortir(),
    cadres: cadres,
    livres: livres,
    ouvrirCadre: ouvrirCadre,
    ouvrirLivre: ouvrirLivre
};

/* ---------- 15 bis. Marcher dans la chambre (clavier, boutons tactiles) ---------- */
// Touches : ZQSD (clavier français) ou WASD (clavier anglais) — c'est la même position sur le clavier —
// et les flèches. e.code donne la position physique de la touche, quelle que soit la langue du clavier.
const touches = { avant: false, arriere: false, gauche: false, droite: false };
const CODES = {
    KeyW: 'avant', ArrowUp: 'avant', KeyS: 'arriere', ArrowDown: 'arriere',
    KeyA: 'gauche', ArrowLeft: 'gauche', KeyD: 'droite', ArrowRight: 'droite'
};
function sceneVisible() {
    const rect = conteneur.getBoundingClientRect();
    return rect.top < window.innerHeight && rect.bottom > 0;
}
window.addEventListener('keydown', (e) => {
    const direction = CODES[e.code];
    if (!direction || !dansLaChambre || !sceneVisible()) { return; }
    if (document.querySelector('dialog[open]') || /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { return; }
    touches[direction] = true;
    e.preventDefault();   // évite que les flèches fassent défiler la page
});
window.addEventListener('keyup', (e) => { const direction = CODES[e.code]; if (direction) { touches[direction] = false; } });
window.addEventListener('blur', () => { for (const k in touches) { touches[k] = false; } });

// Boutons de déplacement pour téléphone et tablette (affichés par le CSS sur les écrans tactiles)
const pave = document.createElement('div');
pave.className = 'pave-3d';
pave.hidden = true;
[['avant', '▲'], ['gauche', '◀'], ['arriere', '▼'], ['droite', '▶']].forEach(([direction, symbole]) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'pave-' + direction;
    b.textContent = symbole;
    b.setAttribute('aria-label', 'Marcher : ' + direction);
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); touches[direction] = true; });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((nom) => b.addEventListener(nom, () => { touches[direction] = false; }));
    pave.appendChild(b);
});
conteneur.appendChild(pave);

// Collisions : on ne traverse ni les murs ni les meubles.
// Chaque meuble est un rectangle vu du dessus : [xMin, xMax, zMin, zMax]
const RAYON_CORPS = 0.25;
const MEUBLES = [
    [BUREAU_X - 1.42, BUREAU_X + 1.42, BUREAU_Z - 0.42, BUREAU_Z + 0.42],   // bureau
    [BUREAU_X - 0.3, BUREAU_X + 0.3, BUREAU_Z + 0.45, BUREAU_Z + 1.05],     // chaise
    [BIB_X - 0.55, BIB_X + 0.55, -2.5, BIB_Z + 0.25],                      // bibliothèque
    [2.35, 2.85, -2.5, -1.85]                                              // plante
];
function positionLibre(x, z) {
    const surBalcon = z > -1.3 + RAYON_CORPS && z < 0.3 - RAYON_CORPS;   // on peut sortir par la porte-fenêtre
    if (x < -3 + RAYON_CORPS || z < -2.5 + RAYON_CORPS || z > 2.5 - RAYON_CORPS) { return false; }
    if (x > (surBalcon ? 4.3 : 3) - RAYON_CORPS) { return false; }
    if (x > 3 - RAYON_CORPS && !surBalcon) { return false; }
    return !MEUBLES.some(([x1, x2, z1, z2]) => x > x1 - RAYON_CORPS && x < x2 + RAYON_CORPS && z > z1 - RAYON_CORPS && z < z2 + RAYON_CORPS);
}
const VITESSE = 1.6;   // mètres par seconde (une marche tranquille)
function marcher(dt) {
    if (!dansLaChambre || animation) { return; }
    const avance = (touches.avant ? 1 : 0) - (touches.arriere ? 1 : 0);
    const cote = (touches.droite ? 1 : 0) - (touches.gauche ? 1 : 0);
    if (!avance && !cote) { return; }
    // Devant = là où l'on regarde, mais à plat (on ne s'envole pas en levant les yeux)
    const devantX = -Math.sin(lacet);
    const devantZ = -Math.cos(lacet);
    let dx = (devantX * avance + Math.cos(lacet) * cote);
    let dz = (devantZ * avance - Math.sin(lacet) * cote);
    const longueur = Math.hypot(dx, dz);
    dx = dx / longueur * VITESSE * dt;
    dz = dz / longueur * VITESSE * dt;
    // On teste x puis z séparément : ainsi on glisse le long d'un mur au lieu de rester bloqué
    if (positionLibre(camera.position.x + dx, camera.position.z)) { camera.position.x += dx; }
    if (positionLibre(camera.position.x, camera.position.z + dz)) { camera.position.z += dz; }
    // Petit balancement de la marche, très léger
    camera.position.y = HAUTEUR_YEUX + Math.sin(performance.now() * 0.012) * 0.012;
}

// Petit tutoriel, affiché à la première entrée
function montrerTutoriel() {
    pave.hidden = false;
    let dejaVu = false;
    try { dejaVu = localStorage.getItem('tuto-chambre') === 'vu'; } catch (e) { /* stockage indisponible */ }
    if (dejaVu) { return; }
    const tuto = document.createElement('div');
    tuto.className = 'tuto-3d';
    tuto.innerHTML = '<p><b>Bienvenue dans ma chambre !</b></p>'
        + '<p><kbd>Z</kbd><kbd>Q</kbd><kbd>S</kbd><kbd>D</kbd> ou les flèches pour marcher</p>'
        + '<p>Glissez avec la souris (ou le doigt) pour regarder autour de vous</p>'
        + '<p>Cliquez sur un objet pour l\'ouvrir · molette pour zoomer</p>';
    const ok = document.createElement('button');
    ok.type = 'button';
    ok.textContent = 'C\'est parti';
    ok.addEventListener('click', () => tuto.remove());
    tuto.appendChild(ok);
    conteneur.appendChild(tuto);
    try { localStorage.setItem('tuto-chambre', 'vu'); } catch (e) { /* stockage indisponible */ }
}

/* ---------- 16. Boucle d'animation ---------- */
let visible = true;
new IntersectionObserver((entrees) => { visible = entrees[0].isIntersecting; }).observe(conteneur);
const horlogeAnim = new THREE.Clock();
let derniereSeconde = -1;

rendu.setAnimationLoop(() => {
    if (!visible || document.hidden) { return; }
    const temps = performance.now() / 1000;

    // Porte : de 0 à -100 degrés autour de la charnière (elle s'ouvre vers la chambre)
    if (animPorte) {
        const t = Math.min((performance.now() - animPorte.debut) / animPorte.duree, 1);
        pivotPorte.rotation.y = THREE.MathUtils.degToRad(animPorte.de + (animPorte.a - animPorte.de) * adoucir(t));
        if (t === 1) { animPorte = null; }
    }
    if (animation) {
        const t = Math.min((performance.now() - animation.debut) / animation.duree, 1);
        const k = adoucir(t);
        camera.position.lerpVectors(animation.depuisCamera, animation.versCamera, k);
        orienterVers(new THREE.Vector3().lerpVectors(animation.depuisCible, animation.versCible, k));
        if (t === 1) {
            const ensuite = animation.ensuite;
            animation = null;
            if (ensuite) { ensuite(); }
        }
    }
    marcher(Math.min(horlogeAnim.getDelta(), 0.05));

    // Horloge : mise à jour une fois par seconde
    const seconde = Math.floor(Date.now() / 1000);
    if (seconde !== derniereSeconde) {
        derniereSeconde = seconde;
        mettreAJourAiguilles();
        const { h, m } = heureParis();
        heureBandeau.textContent = (nuit ? '☾ ' : '☀ ') + String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0') + ' Paris';
        if (!infobulle.hidden) { remplirInfobulle(); }
    }
    matLED.emissiveIntensity = 1.8 + Math.sin(temps * 1.5) * 0.3;   // la LED « respire » doucement

    rendu.render(scene, camera);
    placerEtiquettes();
});
