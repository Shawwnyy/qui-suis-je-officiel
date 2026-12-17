# 📜 Historique des mises à jour — Qui suis-je ?

Les mises à jour les plus récentes sont en haut. Chaque ligne « 🔖 » donne le numéro du commit Git (`git show <numéro>` montre le détail).
Les chiffres de version « V… » sont ceux des fichiers du dépôt (`js/patches/NNN-vXX-….js`) ; les tests correspondants sont listés dans le README.

> **À savoir** : l'historique Git du dépôt commence le **28 octobre 2026** (premier commit = 322 fichiers déjà présents). Ce qui existait avant (V9 → V40) est
> reconstitué à la fin de ce fichier d'après les en-têtes du code : c'est un résumé fidèle mais sans dates précises.

---

## Jeudi 17 décembre 2026

### 🏁 V71 — Certifications pour tous les thèmes, 5 à 50 questions, mini certificat de fin de partie
- **🎓 Niveaux en pourcentage** (20 / 40 / 60 / 80 / 100 % = Initié → Grand Maître) pour **toute longueur** : 5, 10, 15, 20, 25, 30, 35, 40, 45, 50 questions ou « Toutes » les questions du thème ; Expert et Grand Maître à partir de 10 questions.
- **🔢 Choix de la longueur de l'entraînement** (catalogue des thèmes et « Mes certifications »), mémorisé ; l'échelle de fin d'entraînement affiche le score à atteindre pour chaque niveau.
- **📥 Mini certificat à la fin de chaque partie** : image PNG avec ton nom, le nombre de questions, **la date et l'heure**, ton niveau et **chaque thème joué avec son score et son niveau** ; bouton « Partager l'image » sur téléphone.
- **Les parties comptent** : chaque thème joué au moins 5 fois dans une partie alimente sa certification (message « nouvelle certification »). La « question impossible » bonus n'est pas comptée.
- **📜 Un certificat par thème** re-téléchargeable depuis « Mes certifications » avec le **thème, le score et la date du meilleur résultat**.
- Tests : `tests/v69.test.js` (74), `tests/e2e/v71.e2e.js` (16 : entraînement de 15 et « Toutes », 5/5 sur 5 questions, vraie partie de 5 questions, mini certificat téléchargé).

## Mercredi 16 décembre 2026

### 🎓 V70 — Certifications : de « Initié » à « Grand Maître »
- **5 niveaux de certification par thème** selon le meilleur score à l'entraînement de 10 questions : **2/10 🌱 Initié, 4/10 📗 Apprenti, 6/10 🎯 Confirmé, 8/10 🎓 Expert, 10/10 👑 Grand Maître**. Un moins bon résultat ne fait jamais redescendre ; les anciens carnets sont repris (niveau déduit du meilleur score).
- **🎖️ Grade global** (Débutant → Initié → Apprenti → Confirmé → Expert → Maître → Grand Maître → Légende vivante) d'après les niveaux de tous les thèmes, avec message « Nouveau grade ».
- **Fin d'entraînement** : échelle des 5 niveaux, prochain niveau à viser, **📜 certificat** PNG (dès 2/10 ; « diplôme » dès 8/10) et bouton « 🎓 Partager ma certification ».
- **🎓 Écran « Mes certifications »** : grade et progression, effectifs par niveau, parcours par thème, « Passer une certification » ; niveau affiché dans le catalogue des thèmes.
- Nouveaux boutons « 🏋️ Entraînement » et « 🎓 Certifications » sur l'accueil et dans le menu 🧰 (les médailles restent).
- Tests : `tests/v69.test.js` passe à 65 vérifications et `tests/e2e/v69.e2e.js` à 64.

### ⚔️ V69 — Défi à un ami, sprint Vrai/Faux, révision espacée, fiches, médailles et diplôme
- **⚔️ Défi à un ami par lien ou QR code** (sans serveur ni compte) : les mêmes 10 questions pour les deux joueurs, score à battre, verdict (victoire, défaite, égalité) et lien de revanche. Prénom nettoyé, score borné, somme de contrôle : un lien hostile ou périmé est sans effet.
- **⚡ Sprint Vrai / Faux** de 60 s (clavier, balayage tactile ou boutons), combo, rang, record, liste des erreurs corrigées, partage du score.
- **🧠 Révision espacée (Leitner 1, 3, 7, 21 jours)** alimentée par toutes les erreurs (quiz du jour, entraînement, sprint, fiches, parties à plusieurs) ; compteur sur le bouton « Réviser » de l'accueil.
- **🃏 Fiches de révision** par thème, au hasard ou sur les erreurs à revoir.
- **🥇 Médailles bronze / argent / or par thème**, écran « Mes médailles » et **🎓 diplôme PNG** (1600 × 1131) dès 8/10 avec le prénom saisi.
- Accueil : 4 boutons (Sprint, Défier un ami, Réviser, Fiches) ; menu 🧰 : nouvelle section « 🔥 Nouveaux modes » ; 🃏 dans le catalogue des thèmes.
- **🐛 Défi du jour** : il tirait ses questions dans `QUESTIONS`, qui varie d'un chargement à l'autre (calcul mental, images, variantes) ; deux appareils pouvaient donc recevoir des questions différentes. Il utilise maintenant la banque fixe (`V35_BANK`), comme le défi à un ami.
- **🐛 Quiz plein écran** : la colonne de boutons ronds de droite ne recouvre plus les boutons « Vrai », « Partager mon score »…
- Tests : `tests/v69.test.js` (57) et `tests/e2e/v69.e2e.js` (47) ; `tests/v67.test.js` attend la nouveauté V69.

### 🧭 V68 — Menus lisibles : tuiles nommées, étiquettes, QR dans la salle d'attente
- **🧰 Menu en grosses tuiles nommées** (Jouer · Salle et amis · Réglages et outils) qui reprennent tous les boutons de la colonne de droite et ajoutent : 🎲 Thème au hasard, 📋 Copier le code, 🔗 Copier le lien, 🔠 / 🔡 taille du texte, 🏷️ Nommer les boutons, 🔄 Recharger le jeu.
- **🏷️ Étiquettes** sur les boutons ronds de droite (9 s à la première visite, puis dans le menu).
- **📱 QR code visible directement dans la salle d'attente** + gros bouton « 🧰 Menu » sur l'accueil.
- **🐛 Colonne de droite** : sur un écran court elle se coupait en deux colonnes par-dessus le titre ; les boutons rétrécissent maintenant.
- Tests : `tests/e2e/v67.e2e.js` passe à 55 vérifications.

### 💻 V67 — Questions sur les logiciels, QR code et nouveau menu « Plus » dans les menus de droite
- **11 nouveaux thèmes (388 questions)** : Wireshark, Excel, PowerPoint, Canva, YouTube, Word, logiciels célèbres, photo / vidéo / audio, outils de cybersécurité, Windows / macOS / Linux, Gmail / Google / Microsoft 365 (fichiers `js/data/bank/211…221`). La grille de thèmes passe de 232 à 243.
- **📱 QR code dans les menus de droite** : QR du lien de la salle avec le code, copier / partager, **grand écran** pour projeter ; petit QR aussi dans « 🏠 Ma salle ».
- **🧰 Menu « Plus »** : accès au QR, au Défi du jour, au carnet, au classement de la soirée, aux thèmes, au plein écran et aux nouveautés.
- **📚 Catalogue des thèmes** avec recherche (accents et majuscules ignorés) et **entraînement solo de 10 questions** sur le thème choisi (ne compte ni pour les XP ni pour la série).
- Le Défi du jour accepte maintenant un jeu de questions de taille quelconque (`V66.startSet`), utilisé par l'entraînement.
- Tests : `tests/v67.test.js` (29) et `tests/e2e/v67.e2e.js` (39). Les tests qui comptaient « 232 thèmes » comparent désormais la grille au nombre réel de thèmes du jeu ; l'attente de la carte de score (`v66.e2e.js`) est active au lieu d'être fixée à 1,5 s.

### 🎉 V66 — Défi du jour, carnet (XP et badges), classement de la soirée, carte de score
- **📅 Défi du jour** (solo, sans serveur) : les mêmes 10 questions pour tout le monde chaque jour (tirées d'après la date, difficulté croissante, thèmes tous différents), 20 s par question, un seul défi compté par jour, mode entraînement, série de jours 🔥, grille 🟩🟥🟨 et partage.
- **🏅 Carnet** : XP, niveaux et titres, 15 badges, statistiques ; notifications « Badge débloqué » / « Niveau supérieur » ; tout reste sur l'appareil.
- **🌙 Classement de la soirée** : points et victoires cumulés sur plusieurs parties dans la même salle, affiché sur l'écran final (sans nouveau message réseau).
- **📸 Carte de score** : image PNG à partager (podium avec les photos de profil, rang, bonnes réponses, combo).
- **🐛 Trouvé par les tests** : un joueur nommé « __proto__ » aurait pu fausser le classement de la soirée (noms maintenant stockés avec un préfixe).
- Tests : `tests/v66.test.js` (46 vérifications) et `tests/e2e/v66.e2e.js` (52 vérifications, vraie partie à 2).

### 👤 V65 — Photo de profil qui marche vraiment (téléphone et ordinateur), QR code d'invitation, correctifs
- **🐛 Bug majeur corrigé** : l'hôte reconstruisait la fiche de chaque invité (V54) avec **sa propre** photo ; tous les invités s'affichaient donc avec la photo de l'hôte et leur propre photo était perdue. La photo et l'émoji envoyés par l'invité sont maintenant lus *avant* la reconstruction, contrôlés, puis remis sur sa fiche.
- **🐛 Photo de téléphone refusée** : la limite était de 3 Mo, or une photo de téléphone fait 3 à 12 Mo. Limite portée à 40 Mo ; l'image est réduite sur l'appareil (160 px, ≈ 8 ko) avant d'être envoyée.
- **🐛 Galerie impossible sur mobile** : l'attribut `capture` forçait l'appareil photo. Deux boutons : **🖼️ Galerie / Choisir une photo** (fichiers, sans `capture`) et **📷 Selfie** (téléphone seulement). Glisser-déposer et **Ctrl+V** sur ordinateur. Les fichiers sans type MIME (certains sélecteurs Android) sont reconnus par leur extension ; HEIC/HEIF et SVG donnent un message clair.
- **✂️ Recadrage** (`window.V65Crop`) : déplacer (doigt / souris), zoomer (curseur, molette, pincement), pivoter de 90°, annuler (bouton ou Échap).
- **💾 Profil mémorisé sur l'appareil** (prénom, photo, émoji) ; lien « 🗑️ Oublier mon profil sur cet appareil ». Même aperçu dans « Créer » et « Rejoindre » (avant, la photo choisie dans l'une était envoyée sans rien afficher dans l'autre).
- **😎 Émoji choisi** (au lieu d'un émoji tiré au hasard) pour ceux qui n'ont pas de photo.
- **Carte « Mon profil »** dans la salle d'attente (hôte) et l'écran d'attente (invités) : changer ou retirer sa photo sans quitter la salle (le message `v18PhotoUpdate` existait côté hôte mais personne ne l'envoyait ; sa photo était en plus tronquée à 180 000 caractères, donc cassée).
- **🔒 Contrôles côté hôte** : seuls JPEG / PNG / WebP en base64 sont acceptés (≤ 20 000 caractères), au plus 40 joueurs avec photo, un invité ne peut changer que sa propre photo.
- Photo aussi sur le **classement final** (ligne retrouvée par « émoji + prénom ») et sur le **podium d'un seul joueur** (la photo n'apparaissait pas).
- **📱 QR code d'invitation** (`js/invite/qr.js`, générateur maison, aucun serveur) : bouton « Afficher le QR code » dans la salle ; on le scanne avec l'appareil photo, la salle s'ouvre.
- **🐛 Boutons flottants** (Son, Effets, horloge) qui **recouvraient le dernier bouton** de l'accueil sur téléphone : marge ajoutée en bas de page.
- **Écran maintenu allumé** pendant la salle et la partie (Wake Lock) : sur téléphone, la mise en veille coupait la connexion.
- **Messages d'erreur clairs** : « Aucune partie trouvée avec le code … » (au lieu de « Impossible de rejoindre la partie »), panne réseau, et nouvelle tentative automatique si le code de salle est déjà pris.
- Étiquettes d'accessibilité sur les drapeaux de langue (🇫🇷 🇬🇧 🇪🇸).
- Tests : `tests/e2e/profil.e2e.js` (46 vérifications : grosse photo, recadrage, formats, mémoire, salle à deux navigateurs, triche, QR, écran allumé, podium) et `tests/qr.test.js` (164 vérifications ; vérifié aussi avec le décodeur d'OpenCV).

---

## Samedi 31 octobre 2026

### 🗣️ V64.2 — « Zéro. Bonne chance à toutes et à tous ! » avant la 1re question (essayé sur le site en ligne) — 🔖 voir `git log` (19 h)
- Essai réel dans un navigateur Windows : la voix de départ parlait bien, mais « Zéro. Bonne chance… » partait *après* le début de la 1re question et se faisait lire après elle. Ils partent maintenant 0,6 s après l'affichage du « 1 », et la lecture de la question attend la fin de l'annonceur.
- Une bannière « 🍀 Bonne chance à toutes et à tous ! » s'affiche aussi à l'écran (au cas où le son de l'appareil est coupé).

### 🗣️ V64.1 — La voix grave suit enfin le vrai compte à rebours — 🔖 `4e693dd` (18 h 50)
- **Correctif** : la voix de départ n'était branchée que sur un ancien compte à rebours (inutilisé depuis la V32) ; elle ne parlait donc jamais en vrai. Elle suit maintenant le compte à rebours réellement affiché : « La partie commence dans trois secondes… Deux… Un… Zéro… **Bonne chance à toutes et à tous !** », puis la question est lue.
- La voix est « débloquée » au premier clic/toucher (exigence des navigateurs), évite le bug Chrome du `cancel()` suivi de `speak()`, et **Son ON** dit « Voix activée. » pour vérifier qu'elle marche.
- La lecture des questions à voix haute (V43) n'interrompt plus l'annonceur et ne se fait plus couper par lui.
- Tests : `tests/voice64.test.js` (séquence pure), `tests/e2e/v64.e2e.js` (vrai lancement de partie, ordre et minutage des phrases).

### 🗣️ V64 — Voix grave, boutons à droite, flammes, Vitesse/Bombe et 140 questions par thème — 🔖 `55d1da9` (18 h)
- **Voix grave** : « La partie commence. Trois. Deux. Un. » dans les 3 dernières secondes avant le départ, puis « Bonne chance ! » ; elle annonce aussi la dernière question et les tours spéciaux.
- **Son, Effets et micro** regroupés en bas à droite.
- **🔥 Flammes de série** (3, 5, 8 bonnes réponses d'affilée), **⚡ Question Vitesse** (bonus de rapidité ×3) et **💣 Question Bombe** (−400 pts si on se trompe).
- **🔁 Système de variantes** : ≈ 14 700 questions dérivées (inversées + duo) ajoutées aux thèmes qui en manquaient → **≈ 141 questions par thème en moyenne** (les 100 derniers thèmes : de ≈ 26 à ≈ 77). Ce sont des variantes de faits déjà vérifiés, pas de nouveaux faits.
- Tests : `tests/voice64.test.js`, `tests/variants.test.js`, `tests/readtime.test.js`, `tests/e2e/v64.e2e.js`.

### 🎆 V63 — Feux d'artifice, rattrapage des erreurs, partage et fiches — 🔖 `29e224b` (13 h 28)
- **Bruit de feu d'artifice** à chaque réponse (synthétisé, aucun fichier) : bonne réponse = tir complet en 2 bouquets ; mauvaise réponse = petit tir plus grave ; fin de partie = salve de 10 tirs + final.
- **Étincelles** à l'écran, secousse et vibration sur une erreur ; bouton **« 🎆 Effets ON/OFF »** à côté du bouton Son ; respect de « Son OFF » et de « moins d'animations ».
- Sur la carte « 📚 Justifications » : **🔁 Refais tes erreurs** (mini-quiz sur tes questions ratées), **📤 Partager mon score** (🟩🟥⬜ façon Wordle), **📋 Copier** et **⬇️ Télécharger** les fiches de révision, **🎆 Feu d'artifice** (rejoue la salve), **🔊 Lire** à voix haute.
- Tests : `tests/fireworks.test.js`, `tests/e2e/fx.e2e.js`, `tests/e2e/finaljustif.e2e.js` (étendu).

### 📚 V62 — Justifications pour apprendre, écran bonus/malus en grand, chrono après la lecture — 🔖 `c47a0f1` (10 h 17)
- **Carte « 📚 Justifications »** sur l'écran final : une ligne par question (juste ✅, fausse ❌ ou sans réponse ⏱️) avec la bonne réponse, l'explication, ce que tu avais répondu, un « Ne confonds pas », un repère chiffré, une question voisine du même thème et un mot d'encouragement ; filtres « À revoir » / « Tout ouvrir ».
- Les rapports (PDF « Réviser », CSV, « Rapport Qui suis-je N ») et la carte de correction entre les questions reprennent ces compléments (justification jusqu'à 560 caractères).
- **Écran bonus / malus en plein écran** : vert pour un bonus, rouge pour un malus, violet pour un malus bloqué ; un clic le ferme.
- **Le chrono démarre après la lecture** de la question (2 à 7 s, réponses verrouillées, bandeau « 📖 Lis la question ») ; annonce en grand des tours spéciaux (piège ×5, or ×2, éclair, chance).
- **Temps restant visible après ta réponse** ; les autres joueurs voient « Léo a répondu · il reste N s ».
- Tests : `tests/readtime.test.js`, `tests/e2e/clock.e2e.js`, `tests/e2e/finaljustif.e2e.js`.

---

## Vendredi 30 octobre 2026

### 📖 Nouveaux thèmes et justifications dans les rapports — 🔖 `77683ee` (16 h 42) et 🔖 `11fe1ee` (16 h 44)
- **🔍 Trouve la différence** et **🧐 Trouve l'intrus** : deux images côte à côte dessinées par le jeu (SVG), régénérées à chaque partie.
- **29 nouveaux thèmes** de questions (acronymes et sigles, dactylographie, jeux de cartes, conjugaison, homophones, figures de style, proverbes, etc.) : la grille passe de 201 à **232 thèmes**.
- Septième champ facultatif dans les fichiers de questions : l'**explication** de la bonne réponse.
- **Bonne réponse + pourquoi** dans le PDF des statistiques (section « Réviser »), le CSV, le « Rapport Qui suis-je N » et l'export de l'historique.
- README mis à jour avec les chiffres réels (≈ 18 400 questions tirables : 14 800 de texte + ≈ 3 600 en images ou générées).

---

## Jeudi 29 octobre 2026

### ✉️ Statistiques par e-mail
- 🔖 `185e837` (21 h 37) — bouton **« Envoyer maintenant »** (envoi direct via EmailJS, sans serveur), réglage guidé, limites et messages d'erreur clairs.
- 🔖 `6660bda` (21 h 22) — envoi par e-mail **sans serveur** (messagerie, Gmail, Outlook, PDF joint par partage), bilan perso en tête, adresse retenue en option.

### 📈 Statistiques et cours
- 🔖 `2bbc680` (20 h 53) — vrais graphiques pour « champion de chaque catégorie » et « carte des forces », choix Graphique/Tableau retenu, barre d'onglets qui garde sa position.
- 🔖 `1f4843c` (20 h 38) — thèmes de cours visibles seulement dans une salle créée depuis un cours ; **justification des points** (calcul, or, piège, pouvoirs) ; plus de phrase absurde autour des réponses déjà complètes.

### 🎁 Pouvoirs, pronostic et pièges
- 🔖 `e6513d3` (20 h 03) — **écrans vert / rouge complets** : Roue multiplicatrice, Armures, Miroir, pronostic et pièges ; « Oublier » tient en pleine partie.
- 🔖 `f8b1510` (19 h 36) — **pronostic de fin** (place juste : score ×2, sinon ÷2), **questions pièges** (×5 / −300 pts), **13 pouvoirs de plus**, cases de « Modes fun » réparées.

### ⚙️ Outils de l'hôte
- 🔖 `ef27cb8` (16 h 23) — questions jamais jouées d'abord, difficulté progressive, thèmes favoris et inversion de la sélection.
- 🔖 `c409985` (15 h 36) — écran de configuration : liste des langues réparée, résumé « Ta partie en un coup d'œil », difficulté, code de configuration à partager ; statistiques : onglets Catégories et Profils.

### 🏠 Salles
- 🔖 `6669f61` (14 h 03) — places jusqu'à 9 999, onglets **Duels** et **Faits marquants**, grandes salles bornées.
- 🔖 `a24c9e0` (13 h 39) — places de 1 à ∞, menus « Ma salle » et « Réglages & aide », préréglages de partie (Éclair, Classique, Marathon, Réflexion).
- 🔖 `c2414d7` (13 h 10) — salles : nom, mot de passe, places, verrouillage ; correctifs d'identité et de joueurs refusés.

### 🏆 Équipes, trophées, sondages
- 🔖 `8a6af3c` (12 h 32) — carte de résultat personnelle en image (filigrane géré).
- 🔖 `faa8c6c` (12 h 28) — **trophées de fin de partie**, **sondage éclair**, **raccourcis clavier** (1 2 3 4 / A B C D), corrections de sécurité.
- 🔖 `723782d` (12 h 11) — **équipes**, chat d'équipe et bouton « Montrer le classement » pour l'hôte.

### 🏁 Classement et nouveaux contenus
- 🔖 `099fbf0` (10 h 06) — classement à la moitié des questions affiché à tous les joueurs.
- 🔖 `94e123b` (09 h 49) — onglet **Classement** : image 1er, 2e, 3e, 4e… à la mi-partie, à la fin ou après chaque question, avec code de la salle.
- 🔖 `98ae530` (09 h 38) — graphiques sur les questions, récap copiable, onglet « Mes records », PDF complété, accords corrigés.
- 🔖 `c800cfc` (09 h 32) — **201 thèmes** : 24 thèmes de questions et 8 thèmes en images (heure, angles, fractions, coordonnées…) + test SVG.
- 🔖 `25e423b` (09 h 17) — **16 nouveaux pouvoirs** (8 bonus, 8 malus), **écran vert / rouge animé**, règlement détaillé en français, anglais et espagnol.

---

## Mercredi 28 octobre 2026

- 🔖 `7a86450` (19 h 26) — **filigrane** « qui-suis-je-officiel » sur les images de graphiques copiées / téléchargées ; version sans filigrane réservée à l'hôte.
- 🔖 `2e7920f` (19 h 08) — rapport d'appel PDF / ODT disponible sans transcription et après avoir quitté le vocal.
- 🔖 `42d6939` (19 h 02) — transcription : export **ODT** (LibreOffice, Word, Google Docs) en plus du PDF et du texte.
- 🔖 `7d74f23` (18 h 58) — correctif : compteurs de la carte de thème écrasés / coupés, titre de cours coupé en plein mot.
- 🔖 `42f52a0` (18 h 37) — transcription : export PDF avec graphiques (mots les plus dits, qui parle le plus, activité) et graphique en direct dans le panneau.
- 🔖 `c85c4ee` (18 h 21) — transcription : l'export porte l'heure réelle (identique pour tous les participants).
- 🔖 `673fd98` (18 h 11) — **chat vocal** : durée de l'appel, qui parle, temps de parole et transcription partagée.
- 🔖 `59922ca` (17 h 57) — vocal : le test du micro et du son marche aussi pendant le vocal, ta ligne s'allume quand tu parles.
- 🔖 `8de70d7` (17 h 50) — vocal : test du micro (barre de niveau, écoute de soi) et du haut-parleur avant de rejoindre.
- 🔖 `a88e727` (17 h 45) — fenêtre QCM : l'horloge et le bouton vocal ne cachent plus les boutons du bas.
- 🔖 `a69414e` (17 h 40) — **QCM** : une bonne réponse différente par question, jeu à plusieurs, chat vocal et lien d'invitation.
- 🔖 `22cf74d` (16 h 08) — tous les graphiques au même style (grille, graduations, titres d'axes, légende en haut, en-tête de carte uniforme) + axe gradué dans le PDF. **Premier commit du dépôt** (322 fichiers : jeu complet, banque de questions, tests).

---

## Avant l'historique Git (V9 → V47, reconstitué d'après le code)

Résumé par version, dans l'ordre des fichiers `js/patches/` ; les dates ne sont pas conservées.

| Version | Ce que ça apporte |
|---|---|
| **V9** | Liste de thèmes, sessions enregistrées et rapports de partie |
| **V10 – V10.3** | Activité du profil, heure exacte des messages, indicateur « quelqu'un écrit… » |
| **V11** | Variantes de partie (classique…) |
| **V12 – V13** | Modération du chat (admin, sourdine, messages bloqués) et archive du chat |
| **V14 – V15** | Démarrage sécurisé (un seul minuteur), écran personnalisé avant le compte à rebours, mode « 5 secondes » |
| **V16 – V16.3** | Questions supplémentaires, **rapports PDF corrigés et renommés « Rapport Qui suis-je N »**, pouvoirs spéciaux (Chrono royal, Sablier noir…), descriptions des modes |
| **V17 – V18** | Affichage mobile « pro », **photos de profil** (3 Mo max, recadrées en 256 px) |
| **V19 – V20.8** | Questions et thèmes en plus, correctifs de stabilité, de sortie et de navigation |
| **V21 – V22** | Pack complet de questions, **traductions** (anglais, espagnol), correctif de l'écran de fin |
| **V23 – V23.1** | Deux variantes supplémentaires dans chaque thème, navigation dans les questions, nouvelle banque |
| **V24** | **Anti-triche** (quitter la page pendant une question) |
| **V25 – V26** | Pouvoirs de la vague 2, banque enrichie, correction des blocs d'information |
| **V32 – V33** | Version stable, choix de pouvoir et mise en page des pouvoirs / cibles |
| **V34** | **+120 questions**, corrections iOS |
| **V35** | Gestionnaire de questions personnelles, transitions entre questions, **évènements bonus / malus** pour tous les joueurs |
| **V36 – V36.6** | **Chat rapide** (@pseudo, modifier / supprimer ses messages), bouton « Fermer », **musique YouTube** lancée par l'hôte, fin de partie à défilement libre |
| **V40** | Anti-triche progressif (avertissement, malus, exclusion), **images / vidéos / illustrations** dans les questions, **statistiques**, graphiques et PDF |
| **V41 – V47** | Questions en images (drapeaux, horloges, panneaux, formes, séries d'émojis…), questions de cours (QCM), mode révision, justifications des réponses (V43) et voix off |

Les versions suivantes (V50 et plus : pouvoirs, classement à la mi-partie, équipes, salles, configuration, pronostic, justifications, chrono, feux d'artifice…) sont détaillées plus haut, avec leurs numéros de commit.
