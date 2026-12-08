/* ==========================================================================
   CONFIGURATION DE MA CHAMBRE
   C'est le SEUL fichier à modifier pour changer le contenu de la chambre :
   les livres de la bibliothèque, les images des cadres, le calendrier, la note.
   Pas besoin de toucher au code 3D (chambre.js).
   ========================================================================== */

/* ---------- LES CADRES (mur du fond, au-dessus du bureau) ----------
   Pour mettre une image : dépose le fichier dans le dossier images/
   puis écris son nom dans « image », par exemple : image: 'images/secnum.jpg'
   Laisse image: null tant que tu n'as pas l'image.
   statut : 'obtenu' ou 'bientôt' (un bandeau « BIENTÔT » s'affiche sur le cadre).
   Formats conseillés : JPG ou PNG, en paysage (4/3). */
export const cadres = [
    { titre: 'SecNumacadémie', sousTitre: 'Certificat · ANSSI', statut: 'obtenu', image: null },
    { titre: 'TOEIC', sousTitre: 'Anglais professionnel', statut: 'bientôt', image: null },
    { titre: 'PIX', sousTitre: 'Compétences numériques', statut: 'bientôt', image: null },
    { titre: 'Ma photo', sousTitre: 'Photo personnelle', statut: 'obtenu', image: null }
];

/* ---------- MES CONTACTS (l'enveloppe « Let's connect » sur le bureau) ----------
   Laisse '' (vide) pour cacher une ligne. */
export const contact = {
    email: 'manellaleg02@icloud.com',
    telephone: '',                              // ex. '06 12 34 56 78'
    ville: 'Toulon, Var (83)',
    linkedin: '',                               // ex. 'https://www.linkedin.com/in/ton-profil'
    github: 'https://github.com/ManelLALEG',
    message: 'Une question, une offre d\'alternance pour la rentrée 2027 ? Écrivez-moi, je réponds rapidement.'
};

/* ---------- LA BIBLIOTHÈQUE ----------
   Un livre = une technologie. Pour en ajouter un, copie une ligne et change-la.
   niveau : 'maîtrisé', 'pratiqué' ou 'en apprentissage'
   couleur : la couleur de la tranche du livre. */
export const livres = [
    // Développement et programmation
    { nom: 'PHP', categorie: 'Développement', niveau: 'maîtrisé', couleur: '#5B5FA8', description: 'Langage serveur que j\'utilise pour mes applications web, avec une architecture MVC et PDO pour la base de données.' },
    { nom: 'Java', categorie: 'Développement', niveau: 'maîtrisé', couleur: '#C0392B', description: 'Programmation orientée objet : classes, héritage, encapsulation.' },
    { nom: 'React', categorie: 'Développement', niveau: 'en apprentissage', couleur: '#2C7DA0', description: 'Bibliothèque JavaScript pour construire des interfaces par composants.' },
    { nom: 'Three.js', categorie: 'Développement', niveau: 'pratiqué', couleur: '#1B2550', description: 'Bibliothèque 3D pour le web : c\'est elle qui dessine cette chambre.' },
    { nom: 'Spring Boot', categorie: 'Développement', niveau: 'en apprentissage', couleur: '#5E8C61', description: 'Framework Java pour créer rapidement des applications et des API web.' },
    // Environnements de développement
    { nom: 'NetBeans', categorie: 'Environnements', niveau: 'pratiqué', couleur: '#3F6FB5', description: 'Mon environnement principal pour coder en PHP et en HTML / CSS / JavaScript.' },
    { nom: 'VS Code', categorie: 'Environnements', niveau: 'pratiqué', couleur: '#2B6CB0', description: 'Éditeur de code léger, pratique pour le web et les petits projets.' },
    { nom: 'Eclipse', categorie: 'Environnements', niveau: 'pratiqué', couleur: '#6B4E9B', description: 'Environnement de développement utilisé pour mes projets Java.' },
    { nom: 'Claude', categorie: 'Environnements', niveau: 'pratiqué', couleur: '#D97757', description: 'Assistant d\'IA que j\'utilise pour apprendre, concevoir et relire du code, en vérifiant toujours ses réponses.' },
    // Bases de données
    { nom: 'SQL', categorie: 'Bases de données', niveau: 'maîtrisé', couleur: '#B8860B', description: 'Création de tables, requêtes, jointures, requêtes préparées.' },
    { nom: 'SQL Workbench', categorie: 'Bases de données', niveau: 'pratiqué', couleur: '#8E7CC3', description: 'Outil graphique pour concevoir et interroger des bases de données.' },
    // Infrastructure et systèmes
    { nom: 'Docker', categorie: 'Infrastructure', niveau: 'en apprentissage', couleur: '#2496ED', description: 'Conteneurs pour lancer une application avec tout ce dont elle a besoin.' },
    { nom: 'Machines virtuelles', categorie: 'Infrastructure', niveau: 'maîtrisé', couleur: '#4A5568', description: 'Créer et configurer des environnements isolés pour tester des services.' },
    { nom: 'mRemote', categorie: 'Infrastructure', niveau: 'pratiqué', couleur: '#7A8FA6', description: 'Gestionnaire de connexions à distance (RDP, SSH) vers plusieurs machines.' },
    // Outils professionnels
    { nom: 'GitHub', categorie: 'Outils professionnels', niveau: 'pratiqué', couleur: '#24292E', description: 'Hébergement de mon code et suivi des versions avec Git.' },
    { nom: 'EBP', categorie: 'Outils professionnels', niveau: 'maîtrisé', couleur: '#E07A5F', description: 'Logiciel de gestion (EBP CRM) que je côtoie chaque jour en alternance.' },
    { nom: 'ERP', categorie: 'Outils professionnels', niveau: 'maîtrisé', couleur: '#C9A227', description: 'Progiciels de gestion intégrés : ventes, stocks, finances dans un seul outil.' },
    // Intelligence artificielle
    { nom: 'IA générative', categorie: 'Intelligence artificielle', niveau: 'en apprentissage', couleur: '#B565A7', description: 'Comprendre, cadrer et vérifier les réponses des IA : le cœur de mon projet AM Support.' }
];

/* ---------- LE CALENDRIER ----------
   mois : 1 = janvier, 2 = février, ..., 12 = décembre */
export const calendrier = {
    annee: 2027,
    mois: 2,
    jourEntoure: 8,
    note: 'My Portfolio –\nA new chapter\nbegins'
};

/* ---------- LES POST-IT (petits mots sur les murs) ---------- */
export const postIts = [
    { texte: 'git push\navant 18h !', couleur: '#FFF3A8' },
    { texte: 'Tester sur\nmobile', couleur: '#FAD4E4' },
    { texte: 'Oral BTS :\nje gère !', couleur: '#D9CCF5' }
];

/* ---------- LE TABLEAU EN LIÈGE (mur d'en face) : RGPD ET CYBERSÉCURITÉ ----------
   Un post-it = une notion. Cliquer sur un post-it ouvre sa fiche.
   nom        : le nom complet (titre de la fiche)
   titre      : écrit en gros sur le post-it
   motCle     : petite ligne sous le titre (facultatif)
   definition : l'explication
   Pour le RGPD    : enPratique (un exemple concret)
   Pour les attaques : risques et prevention
   couleur    : la couleur du post-it */
export const murRgpd = [
    { nom: 'Les principes du RGPD', titre: 'Principes', motCle: 'du RGPD', couleur: '#D9CCF5',
      definition: 'Le RGPD est le règlement européen sur la protection des données, appliqué depuis le 25 mai 2018. Les données doivent être traitées de façon licite, loyale et transparente, pour une finalité précise, en restant exactes, limitées au nécessaire, conservées pour une durée définie et sécurisées.',
      enPratique: 'Chaque traitement doit reposer sur une base légale (consentement, contrat, obligation légale…) et être noté dans un registre des traitements.' },
    { nom: 'Les données personnelles', titre: 'Données', motCle: 'personnelles', couleur: '#CFE3F7',
      definition: 'Toute information qui permet d\'identifier une personne, directement ou indirectement : nom, e-mail, téléphone, adresse IP, photo, numéro de client…',
      enPratique: 'Certaines données sont dites « sensibles » (santé, opinions politiques, religion…) : leur traitement est en principe interdit, sauf exceptions prévues par le RGPD.' },
    { nom: 'Le consentement', titre: 'Consentement', motCle: 'libre et éclairé', couleur: '#FAD4E4',
      definition: 'Accord libre, spécifique, éclairé et sans ambiguïté, donné par un acte positif clair. Il peut être retiré à tout moment, aussi facilement qu\'il a été donné.',
      enPratique: 'Pas de case pré-cochée. Pour les cookies non essentiels, refuser doit être aussi simple qu\'accepter.' },
    { nom: 'Le droit d\'accès', titre: 'Droit d\'accès', motCle: 'article 15', couleur: '#D9CCF5',
      definition: 'Toute personne peut savoir si ses données sont traitées et en obtenir une copie, avec la finalité, les destinataires et la durée de conservation.',
      enPratique: 'L\'organisme doit répondre dans un délai d\'un mois (prolongeable de deux mois si la demande est complexe).' },
    { nom: 'Le droit de rectification', titre: 'Rectification', motCle: 'article 16', couleur: '#CFE3F7',
      definition: 'Droit de faire corriger des données inexactes et de compléter des données incomplètes.',
      enPratique: 'Exemple : un client signale une adresse erronée dans un logiciel de gestion ; elle doit être corrigée.' },
    { nom: 'Le droit à l\'effacement', titre: 'Effacement', motCle: '« droit à l\'oubli »', couleur: '#FAD4E4',
      definition: 'Droit d\'obtenir la suppression de ses données, par exemple quand elles ne sont plus nécessaires ou quand on retire son consentement (article 17).',
      enPratique: 'Il existe des exceptions : une entreprise doit par exemple conserver ses factures 10 ans (obligation légale).' },
    { nom: 'La minimisation des données', titre: 'Minimisation', motCle: 'le strict nécessaire', couleur: '#D9CCF5',
      definition: 'On ne collecte que les données adéquates, pertinentes et limitées à ce qui est nécessaire pour l\'objectif poursuivi.',
      enPratique: 'Un formulaire d\'inscription à une newsletter demande l\'e-mail, pas la date de naissance ni le téléphone.' },
    { nom: 'La durée de conservation', titre: 'Conservation', motCle: 'durée limitée', couleur: '#CFE3F7',
      definition: 'Les données ne sont pas gardées indéfiniment : une durée est fixée selon l\'objectif, puis elles sont supprimées, archivées ou anonymisées.',
      enPratique: 'Pour un prospect, la CNIL recommande 3 ans après le dernier contact.' },
    { nom: 'La sécurité des données', titre: 'Sécurité', motCle: 'des données', couleur: '#FAD4E4',
      definition: 'Le responsable doit protéger les données avec des mesures adaptées au risque : chiffrement, contrôle des accès, mots de passe robustes, sauvegardes, journalisation.',
      enPratique: 'En cas de violation de données présentant un risque, il faut prévenir la CNIL dans les 72 heures.' }
];

export const murCyber = [
    { nom: 'Phishing (hameçonnage)', titre: 'Phishing', motCle: 'hameçonnage', couleur: '#FFF3A8',
      definition: 'Un faux message (e-mail, SMS, réseau social) imite un organisme de confiance pour voler des identifiants, des coordonnées bancaires ou faire installer un logiciel malveillant.',
      risques: 'Vol de comptes, fraude bancaire, porte d\'entrée vers tout le réseau d\'une entreprise.',
      prevention: 'Vérifier l\'expéditeur et l\'adresse réelle des liens, ne jamais donner son mot de passe, activer la double authentification, signaler (signal-spam.fr, 33700 pour les SMS).' },
    { nom: 'Ransomware (rançongiciel)', titre: 'Ransomware', motCle: 'rançongiciel', couleur: '#FFC9B9',
      definition: 'Logiciel malveillant qui chiffre les fichiers d\'un ordinateur ou d\'un réseau, puis exige une rançon pour les rendre.',
      risques: 'Arrêt de l\'activité, perte de données, fuite des données volées (double extorsion).',
      prevention: 'Sauvegardes régulières, déconnectées et testées ; mises à jour ; droits limités. L\'ANSSI recommande de ne pas payer la rançon.' },
    { nom: 'Malware (logiciel malveillant)', titre: 'Malware', motCle: 'logiciel malveillant', couleur: '#FFF3A8',
      definition: 'Nom général des programmes conçus pour nuire : virus, vers, chevaux de Troie, logiciels espions…',
      risques: 'Vol de données, prise de contrôle à distance, ralentissement ou panne des machines.',
      prevention: 'Antivirus à jour, mises à jour du système, logiciels uniquement depuis des sources officielles, ne pas ouvrir les pièces jointes douteuses.' },
    { nom: 'DDoS (déni de service distribué)', titre: 'DDoS', motCle: 'déni de service', couleur: '#FFC9B9',
      definition: 'Des milliers de machines piratées (un « botnet ») envoient en même temps un énorme volume de requêtes pour saturer un site ou un serveur et le rendre indisponible.',
      risques: 'Site ou service inaccessible, perte de chiffre d\'affaires, image dégradée.',
      prevention: 'Protection anti-DDoS de l\'hébergeur ou d\'un CDN, limitation du nombre de requêtes, plan de continuité d\'activité.' },
    { nom: 'Ingénierie sociale', titre: 'Ingénierie', motCle: 'sociale', couleur: '#FFF3A8',
      definition: 'Manipuler une personne plutôt qu\'une machine : jouer sur l\'urgence, l\'autorité ou la confiance pour obtenir une information ou une action. Exemples : fraude au président, faux support technique.',
      risques: 'Virement frauduleux, mot de passe ou accès donnés à l\'attaquant.',
      prevention: 'Sensibiliser les équipes, vérifier par un autre canal (rappeler un numéro connu), ne jamais agir dans la précipitation.' },
    { nom: 'Attaque par force brute', titre: 'Force brute', motCle: 'mots de passe', couleur: '#FFC9B9',
      definition: 'Un programme essaie automatiquement un très grand nombre de mots de passe jusqu\'à trouver le bon.',
      risques: 'Compte piraté, surtout avec un mot de passe court, courant ou réutilisé.',
      prevention: 'Mots de passe longs et uniques, gestionnaire de mots de passe, double authentification, blocage après plusieurs échecs.' },
    { nom: 'Usurpation d\'identité', titre: 'Usurpation', motCle: 'd\'identité', couleur: '#FFF3A8',
      definition: 'Se faire passer pour une personne, une entreprise ou un site en utilisant ses informations : faux profil, adresse e-mail imitée, faux site.',
      risques: 'Escroqueries au nom de la victime, atteinte à la réputation, ouverture de comptes frauduleux.',
      prevention: 'Protéger ses données personnelles, configurer SPF, DKIM et DMARC pour les e-mails de l\'entreprise, surveiller ses comptes, porter plainte.' },
    { nom: 'Man-in-the-Middle', titre: 'Man-in-the', motCle: '-Middle', couleur: '#FFC9B9',
      definition: 'L\'attaquant s\'intercale secrètement entre deux parties qui communiquent (par exemple via un faux point d\'accès Wi-Fi) pour lire ou modifier les échanges.',
      risques: 'Vol d\'identifiants, de données bancaires, modification des données échangées.',
      prevention: 'Utiliser HTTPS partout (et HSTS côté serveur), un VPN sur les Wi-Fi publics, ne pas ignorer les alertes de certificat.' }
];
