/* ==========================================================================
   Portfolio de Manel Laleg — JavaScript de la page (sans bibliothèque)
   1. Horloge   2. Apparition au défilement   3. (la porte est dans chambre.js)
   4. Boutons de la chambre   5. Fenêtre d'information des objets
   6. Mode liste   7. Choix de la langue du CV (page cv.html)
   La chambre en 3D elle-même est dans js/chambre.js (Three.js).
   Les deux fichiers communiquent par deux fonctions globales :
     - window.ouvrirObjet(n)  (ici)        : ouvre la fenêtre de l'objet n
     - window.chambre.viser(n) (chambre.js) : déplace la caméra vers l'objet n
   ========================================================================== */

document.addEventListener('DOMContentLoaded', function () {

    /* ---------- 1. Horloge : heure de Toulon ---------- */
    var horloge = document.querySelector('.horloge');
    function mettreAJourHeure() {
        if (!horloge) { return; }
        var texte = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' });
        horloge.textContent = texte + ' à Toulon';
    }
    mettreAJourHeure();
    setInterval(mettreAJourHeure, 30000);

    document.querySelectorAll('.annee').forEach(function (el) { el.textContent = new Date().getFullYear(); });

    /* ---------- 2. Apparition des éléments quand ils arrivent à l'écran ---------- */
    var aAnimer = document.querySelectorAll('.apparition');
    if ('IntersectionObserver' in window) {
        var observateur = new IntersectionObserver(function (entrees) {
            entrees.forEach(function (entree) {
                if (entree.isIntersecting) {
                    entree.target.classList.add('visible');
                    observateur.unobserve(entree.target);
                }
            });
        }, { threshold: 0.15 });
        aAnimer.forEach(function (el) { observateur.observe(el); });
    } else {
        aAnimer.forEach(function (el) { el.classList.add('visible'); });
    }

    /* ---------- 3. La porte d'entrée est maintenant en 3D : voir js/chambre.js (partie 4) ---------- */

    var modale = document.querySelector('.modale');
    if (!modale) { return initialiserCv(); }

    /* ---------- 4. Boutons de la chambre (← Face → Visite Mode liste) ---------- */
    document.querySelectorAll('[data-action]').forEach(function (bouton) {
        bouton.addEventListener('click', function () {
            var action = bouton.dataset.action;
            if (action === 'visite') { ouvrirObjet(1); return; }
            if (action === 'liste') { basculerListe(); return; }
            if (action === 'ambiance' && window.chambre) {
                var estNuit = window.chambre.basculerAmbiance();
                bouton.textContent = estNuit ? '☀ Jour' : '☾ Nuit';   // le bouton propose l'autre ambiance
                return;
            }
            // gauche / centre / droite : c'est la caméra 3D qui bouge
            if (window.chambre) { window.chambre.regarder(action); }
        });
    });

    // Le clavier (ZQSD / WASD / flèches) sert à marcher dans la chambre : voir js/chambre.js (partie 15 bis)

    /* ---------- 5. Fenêtre d'information ---------- */
    var titre = modale.querySelector('#modale-titre');
    var corps = modale.querySelector('.modale-corps');
    var NB_OBJETS = 9;
    var objetCourant = 1;

    var piedModale = modale.querySelector('.modale-pied');

    // Le contenu réglable (livres, cadres) vient de js/config.js
    var config = null;
    import('./config.js').then(function (module) { config = module; }).catch(function () { /* page ouverte sans serveur */ });

    var NOMS_NIVEAUX = { 'maîtrisé': 'maitrise', 'pratiqué': 'pratique', 'en apprentissage': 'apprentissage' };
    function badgeNiveau(niveau) {
        var b = document.createElement('span');
        b.className = 'niveau niveau--' + (NOMS_NIVEAUX[niveau] || 'pratique');
        b.textContent = niveau;
        return b;
    }

    // Ouvre la fenêtre avec un titre et un contenu libre (fiche d'un livre, image d'un cadre)
    function ouvrirContenu(texteTitre, contenu) {
        titre.textContent = texteTitre;
        corps.innerHTML = '';
        corps.appendChild(contenu);
        corps.scrollTop = 0;
        piedModale.hidden = true;   // pas de précédent / suivant ici
        if (!modale.open) { modale.showModal(); }
    }

    function ouvrirFicheLivre(livre) {
        var fiche = document.createElement('div');
        fiche.className = 'fiche-livre';
        fiche.style.setProperty('--couleur-livre', livre.couleur);
        var tete = document.createElement('p');
        tete.className = 'fiche-tete';
        tete.appendChild(badgeNiveau(livre.niveau));
        var cat = document.createElement('span');
        cat.className = 'categorie';
        cat.textContent = livre.categorie;
        tete.appendChild(cat);
        var texte = document.createElement('p');
        texte.textContent = livre.description;
        fiche.appendChild(tete);
        fiche.appendChild(texte);
        ouvrirContenu(livre.nom, fiche);
    }
    window.ouvrirFicheLivre = ouvrirFicheLivre;

    // Fiche d'un post-it du tableau en liège (RGPD ou cyberattaque)
    function ouvrirFichePostIt(item, type) {
        var fiche = document.createElement('div');
        fiche.className = 'fiche-postit';
        fiche.style.setProperty('--couleur-postit', item.couleur);
        var tag = document.createElement('p');
        tag.className = 'fiche-tete';
        var badge = document.createElement('span');
        badge.className = 'niveau ' + (type === 'rgpd' ? 'niveau--pratique' : 'niveau--apprentissage');
        badge.textContent = type === 'rgpd' ? 'RGPD' : 'Cyberattaque';
        tag.appendChild(badge);
        fiche.appendChild(tag);
        var sections = type === 'rgpd'
            ? [['Définition', item.definition], ['En pratique', item.enPratique]]
            : [['Définition', item.definition], ['Les risques', item.risques], ['Se protéger', item.prevention]];
        sections.forEach(function (sec) {
            if (!sec[1]) { return; }
            var h = document.createElement('h4');
            h.textContent = sec[0];
            var p = document.createElement('p');
            p.textContent = sec[1];
            fiche.appendChild(h);
            fiche.appendChild(p);
        });
        ouvrirContenu(item.nom || item.titre, fiche);
    }
    window.ouvrirFichePostIt = ouvrirFichePostIt;

    function ouvrirImage(cadre) {
        var bloc = document.createElement('figure');
        bloc.className = 'image-grande';
        if (cadre.image) {
            var img = document.createElement('img');
            img.src = cadre.image;
            img.alt = cadre.titre;
            bloc.appendChild(img);
        } else {
            var vide = document.createElement('div');
            vide.className = 'image-vide';
            vide.textContent = cadre.statut === 'bientôt' ? 'Certification en préparation : bientôt !' : 'Image à venir';
            bloc.appendChild(vide);
        }
        var legende = document.createElement('figcaption');
        legende.textContent = cadre.sousTitre || '';
        bloc.appendChild(legende);
        ouvrirContenu(cadre.titre, bloc);
    }
    window.ouvrirImage = ouvrirImage;

    // Remplit les listes des objets 3 (cadres) et 4 (livres) à partir de config.js
    function remplirListes() {
        if (!config) { return; }
        var galerie = corps.querySelector('.galerie-cadres');
        if (galerie) {
            config.cadres.forEach(function (cadre) {
                var b = document.createElement('button');
                b.type = 'button';
                b.className = 'vignette';
                b.innerHTML = '<b></b><span></span>';
                b.querySelector('b').textContent = cadre.titre;
                b.querySelector('span').textContent = (cadre.sousTitre || '') + (cadre.statut === 'bientôt' ? ' · bientôt' : '');
                b.addEventListener('click', function () { ouvrirImage(cadre); });
                galerie.appendChild(b);
            });
        }
        [['.postits-rgpd', config.murRgpd, 'rgpd'], ['.postits-cyber', config.murCyber, 'cyber']].forEach(function (zone) {
            var bloc = corps.querySelector(zone[0]);
            if (!bloc || !zone[1]) { return; }
            zone[1].forEach(function (item) {
                var b = document.createElement('button');
                b.type = 'button';
                b.className = 'postit-mini';
                b.style.setProperty('--couleur-postit', item.couleur);
                var t = document.createElement('b');
                t.textContent = item.titre;
                var m = document.createElement('span');
                m.textContent = item.motCle || '';
                b.appendChild(t);
                b.appendChild(m);
                b.addEventListener('click', function () { ouvrirFichePostIt(item, zone[2]); });
                bloc.appendChild(b);
            });
        });
        var contacts = corps.querySelector('.contacts');
        if (contacts && config.contact) { remplirContacts(contacts, config.contact); }
        var liste = corps.querySelector('.liste-livres');
        if (liste) {
            config.livres.forEach(function (livre) {
                var b = document.createElement('button');
                b.type = 'button';
                b.className = 'livre';
                b.style.setProperty('--couleur-livre', livre.couleur);
                var nom = document.createElement('b');
                nom.textContent = livre.nom;
                b.appendChild(nom);
                b.appendChild(badgeNiveau(livre.niveau));
                b.addEventListener('click', function () { ouvrirFicheLivre(livre); });
                liste.appendChild(b);
            });
        }
    }

    // Mes coordonnées (partie « contact » de js/config.js) ; une ligne vide n'est pas affichée
    function remplirContacts(bloc, c) {
        bloc.innerHTML = '';
        var intro = document.createElement('p');
        intro.textContent = c.message || '';
        bloc.appendChild(intro);
        var cartes = document.createElement('div');
        cartes.className = 'cartes';
        var lignes = [
            ['E-mail', c.email, c.email ? 'mailto:' + c.email : ''],
            ['Téléphone', c.telephone, c.telephone ? 'tel:' + c.telephone.replace(/\s/g, '') : ''],
            ['Localisation', c.ville, ''],
            ['LinkedIn', c.linkedin ? 'Voir mon profil' : '', c.linkedin],
            ['GitHub', c.github ? c.github.replace('https://', '') : '', c.github]
        ];
        lignes.forEach(function (ligne) {
            if (!ligne[1]) { return; }
            var carte = document.createElement('div');
            carte.className = 'carte';
            var h = document.createElement('h4');
            h.textContent = ligne[0];
            var p = document.createElement('p');
            if (ligne[2]) {
                var a = document.createElement('a');
                a.href = ligne[2];
                a.textContent = ligne[1];
                if (/^https?:/.test(ligne[2])) { a.target = '_blank'; a.rel = 'noopener'; }
                p.appendChild(a);
            } else {
                p.textContent = ligne[1];
            }
            carte.appendChild(h);
            carte.appendChild(p);
            cartes.appendChild(carte);
        });
        bloc.appendChild(cartes);
    }

    function ouvrirObjet(numero) {
        var modele = document.getElementById('objet-' + numero);
        if (!modele) { return; }
        objetCourant = numero;
        // La caméra 3D va regarder l'objet (si la chambre est chargée)
        if (window.chambre) { window.chambre.viser(numero); }
        // On copie le contenu du <template> dans la fenêtre
        titre.innerHTML = '<span class="num">' + numero + '</span>';
        titre.appendChild(document.createTextNode(modele.dataset.titre));
        corps.innerHTML = '';
        corps.appendChild(modele.content.cloneNode(true));
        remplirListes();
        corps.scrollTop = 0;
        piedModale.hidden = false;
        if (!modale.open) { modale.showModal(); }
    }
    window.ouvrirObjet = ouvrirObjet; // utilisé par chambre.js quand on clique sur un objet 3D

    // Boutons du mode liste
    document.querySelectorAll('.liste-objets [data-objet]').forEach(function (bouton) {
        bouton.addEventListener('click', function () { ouvrirObjet(parseInt(bouton.dataset.objet, 10)); });
    });

    // Précédent / suivant
    modale.querySelectorAll('[data-nav]').forEach(function (bouton) {
        bouton.addEventListener('click', function () {
            var suivant = objetCourant + parseInt(bouton.dataset.nav, 10);
            if (suivant < 1) { suivant = NB_OBJETS; }
            if (suivant > NB_OBJETS) { suivant = 1; }
            ouvrirObjet(suivant);
        });
    });

    // Fermer : bouton ×, touche Échap (géré par <dialog>), ou clic à côté
    modale.querySelector('.fermer').addEventListener('click', function () { modale.close(); });
    modale.addEventListener('click', function (e) { if (e.target === modale) { modale.close(); } });

    /* ---------- 6. Mode liste : même contenu, sans la 3D ---------- */
    var liste = document.querySelector('.liste-objets');
    var boutonListe = document.querySelector('.commandes [data-action="liste"]');
    function basculerListe(forcer) {
        var enListe = forcer === true ? true : liste.classList.contains('cache');
        liste.classList.toggle('cache', !enListe);
        document.querySelector('.scene').classList.toggle('cache', enListe);
        boutonListe.setAttribute('aria-pressed', enListe ? 'true' : 'false');
        boutonListe.textContent = enListe ? 'Mode 3D' : 'Mode liste';
    }
    // Si l'ordinateur ne sait pas afficher la 3D, chambre.js passe en mode liste
    window.passerEnModeListe = function () { basculerListe(true); };

    initialiserCv();
});

/* ---------- 7. CV : choix de la langue (français / anglais) ---------- */
function initialiserCv() {
    var boutonsLangue = document.querySelectorAll('[data-langue]');
    if (!boutonsLangue.length) { return; }

    function choisirLangue(langue) {
        if (langue !== 'fr' && langue !== 'en') { langue = 'fr'; }
        document.documentElement.lang = langue; // le CSS masque l'autre langue
        boutonsLangue.forEach(function (b) {
            b.setAttribute('aria-pressed', b.dataset.langue === langue ? 'true' : 'false');
        });
        document.title = langue === 'en' ? 'Manel Laleg — Resume' : 'Manel Laleg — CV';
        try { history.replaceState(null, '', '?lang=' + langue); } catch (e) { /* ouverture en local : sans effet */ }
    }
    boutonsLangue.forEach(function (b) {
        b.addEventListener('click', function () { choisirLangue(b.dataset.langue); });
    });
    choisirLangue(new URLSearchParams(window.location.search).get('lang'));

    var boutonPdf = document.querySelector('.bouton-pdf');
    if (boutonPdf) {
        boutonPdf.addEventListener('click', function () { window.print(); });
    }
}
