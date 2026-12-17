# 🎮 Qui suis-je ? — quiz multijoueur

Un jeu de quiz **multijoueur en ligne** (FR / EN) qui tourne entièrement dans le navigateur : l'hôte crée une
partie, les autres rejoignent avec un code, et les questions s'enchaînent avec scores, pouvoirs, bonus, chat et podium.
Les joueurs sont reliés en pair-à-pair via [PeerJS](https://peerjs.com/) : **aucun serveur n'est nécessaire** pour jouer.

- **🎙️ Chat vocal à plusieurs** dans la salle (bouton en bas à gauche) : rien à installer, aucun serveur à toi — voir « Chat vocal » plus bas
- **🔗 Lien d'invitation** : l'hôte copie un lien `…/?room=123456`, le camarade l'ouvre et n'a plus qu'à entrer son prénom

- **243 thèmes**, environ **15 200 questions** de texte (221 fichiers de banque), soit **≈ 18 800 questions** au total une fois les questions avec image comptées (mesuré au chargement de la page) : **16 thèmes dessinés par le jeu** et **≈ 700 questions avec image ajoutées à tous les thèmes** (tirées à chaque partie) (4 niveaux : facile, moyen, difficile, impossible)
- Tes propres questions (gestionnaire intégré) et **des QCM générés à partir d'un cours** (PDF, Word, PowerPoint, ODP, Excel, EPUB, page web, audio, vidéo…), **avec les images du cours** pour les PDF
- **Modération stricte** du chat (voir plus bas)
- **Anti-triche progressif** : avertissements, malus, puis exclusion jusqu'à la fin de la partie
- **Questions avec image ou vidéo YouTube** (agrandissables), dont quatre thèmes dessinés par le jeu : questions en images (« de quelle couleur est le pull ? »), **Code de la route en images** (panneaux, feux, priorités à une intersection, rond-point, vitesse selon la météo), **Drapeaux en images** et **Lire l'heure** (horloge à aiguilles)
- **Statistiques et graphiques** de chaque partie (classement, évolution des scores, séries de bonnes réponses, réponses les plus rapides, répartition des temps, faits marquants, **analyses avancées** : course au classement, forme du moment, qui a mené la partie), historique des 12 dernières parties, export **PDF clair ou sombre** (tableaux + tous les graphiques) et CSV

> 📜 L'historique de toutes les mises à jour est dans [CHANGELOG.md](CHANGELOG.md).

## ▶️ Lancer le jeu

Ouvre simplement `index.html` dans un navigateur, ou publie le dossier tel quel (GitHub Pages, n'importe quel hébergement statique).
Le jeu fonctionne aussi en ouvrant le fichier directement (`file://`).

Pour tester en local avec un petit serveur :

```bash
python3 -m http.server 8000      # puis http://localhost:8000/
```

## 📁 Organisation du dépôt

Le fichier unique `index.html` (1,9 Mo) a été découpé. Le comportement du jeu est inchangé.

```
index.html              page + ordre de chargement des scripts
css/
  base.css              styles de base
  features.css          styles des fonctionnalités (chat, pouvoirs, podium…)
  qcm.css               styles de la fenêtre « QCM depuis un cours »
  v40.css               anti-triche, questions avec média, statistiques
  v57.css               écran de configuration : résumé, difficulté, code à partager
  v58.css               outils de l'hôte : jamais jouées, difficulté progressive, thèmes favoris
  v59.css               pronostic de fin, question piège, Brouillard, cases de « Modes fun »
  v43.css               voix off (réglages), justification de la réponse, horloge permanente et roue des bonus / malus
  voicechat.css         bouton et panneau du chat vocal
  v65.css               profil : photo (galerie / selfie), recadrage, carte « Mon profil », QR code, marge en bas de page sur téléphone
  v66.css               Défi du jour, carnet (XP / badges), classement de la soirée, carte de score
  v67.css               menus de droite : QR code, menu « Plus », catalogue des thèmes, petit QR dans « Ma salle »
  v69.css               défi à un ami, sprint Vrai / Faux, révision espacée, fiches, médailles, diplôme
js/
  core/                 moteur du jeu (réseau, joueurs, questions, scores…)
  patches/              évolutions successives, chargées dans l'ordre des numéros
  moderation/           lexique + moteur de modération
  qcm/                  générateur de QCM (generator.js), formats de cours (formats.js), transcription audio / vidéo (transcribe.js),
                        lecture des fichiers et des liens (extract.js), interface (ui.js)
  data/                 questions : banque d'origine + data/bank/NNN-theme.js (un fichier par thème)
                        + visual-questions.js (thème « Questions en images », généré à chaque partie)
                        + road-questions.js (thème « Code de la route en images », généré à chaque partie)
                        + image-themes.js (thèmes « Drapeaux en images » et « Lire l'heure », générés à chaque partie)
                        + image-more.js (8 thèmes de plus : 51 drapeaux, partition, dés, boussole, thermomètre, solides, chiffres romains, graphiques)
                        + image-mix.js (questions avec image ajoutées à TOUS les thèmes, sans rien remplacer)
  media/                media.js : validation et affichage des images / vidéos YouTube / illustrations SVG
  stats/                analysis.js (calculs), charts.js (graphiques SVG), pdf.js (export PDF), stats.js (capture + tableau de bord)
  voice/                voice.js : voix off (la question est lue à voix haute, synthèse vocale du navigateur)
  justif/               justif.js : justification après chaque réponse (bonne ou mauvaise)
  clock/                clock.js : horloge permanente HH:MM:SS en bas à gauche
  wheel/                wheel.js : roue des bonus et malus (entre deux manches)
  fix/                  scroll-top.js : chaque nouvelle question s'affiche en haut de la page
  invite/               invite.js : lien d'invitation (?room=123456) — bouton dans le salon, code pré-rempli à l'ouverture
                        qr.js : QR code de ce lien (générateur intégré, bouton « Afficher le QR code » dans le salon)
  voicechat/            voicechat.js : chat vocal WebRTC en maillage via PeerJS (logique testable + interface)
php/
  qcm.php               OPTIONNEL — extraction, lecture de liens, transcription et mode IA côté serveur (voir plus bas)
tests/                  tests Node (modération, QCM, formats, banque, médias, questions en images, code de la route / drapeaux / horloges en images, statistiques, PDF, justifications / voix off)
```

Ce sont des scripts classiques (pas de bundler, pas de build) : **l'ordre des balises `<script>` de `index.html` compte**.

## 🎙️ Chat vocal (sans serveur, rien à installer)

Dans une salle (salon d'attente, partie, résultats), le bouton **🎙️** apparaît en bas à gauche. **« Rejoindre le vocal »** demande l'accès au micro (si tu refuses ou si tu n'as pas de micro, tu rejoins en **écoute seule**). Chacun peut **couper son micro**, **couper le son des autres** ou **quitter le vocal**, et voit qui parle (liseré vert). Un badge indique combien de personnes sont déjà au vocal.

**Tester son micro et son son.** Le panneau contient un bloc de test, disponible **avant comme pendant le vocal**, sans avoir besoin d'une deuxième personne : **« 🎤 Tester mon micro »** affiche une barre de niveau en direct (elle doit bouger quand tu parles) et confirme « Ton micro fonctionne » ; la case **« M'entendre »** te renvoie ta voix (mets un casque) ; **« 🔔 Tester le son »** joue un bip pour vérifier ta sortie audio. Avant de rejoindre, le test ouvre le micro puis le libère ; pendant le vocal, il mesure le micro déjà ouvert (aucune nouvelle autorisation) et l'arrêter ne coupe pas le vocal. Un micro refusé, absent, coupé ou un vocal en écoute seule sont expliqués clairement. Le test s'arrête tout seul au bout de 30 s, quand tu fermes le panneau, quand tu rejoins/quittes le vocal ou quand tu coupes ton micro. Ta propre ligne s'allume aussi quand tu parles.

**Qui parle, durée de l'appel, temps de parole.** Une pastille à côté du bouton 🎙️ (visible même panneau fermé) affiche la durée de ton appel et le nom de ceux qui parlent en ce moment ; dans le panneau, la ligne de chaque participant s'allume quand il parle et affiche son temps de parole cumulé.

**Transcription.** Dans le panneau, « 📝 Transcrire ma voix » (désactivé par défaut) écrit ce que tu dis, dans la langue choisie (français, anglais, espagnol, allemand, italien, portugais). Chacun ne transcrit que sa propre voix ; l'hôte relaie les phrases, en texte, aux seules personnes au vocal, et l'auteur d'une phrase est celui de la connexion réseau (impossible d'écrire au nom d'un autre). Les phrases (280 caractères, 8 par tranche de 10 s) s'affichent avec le temps écoulé depuis ton arrivée au vocal (l'export .txt porte l'heure réelle, identique pour tous) ; Elle se met en pause quand ton micro est coupé et repart quand tu le réactives. **Graphiques et PDF.** Sous la transcription, le panneau affiche en direct un graphique des **mots les plus dits** (hors mots-outils comme « le », « que », « the ») et de **qui parle le plus**. « 📄 PDF avec graphiques » télécharge un vrai PDF généré dans le navigateur, sans bibliothèque ni serveur (`js/voicechat/transcript.js`) : chiffres clés (durée, participants, phrases, mots), mots les plus dits, nombre de mots par personne, temps de parole mesuré au micro, mots préférés de chacun, activité au fil de l'appel, puis la transcription complète avec l'heure réelle de chaque phrase. Les accents français sont gérés ; les emoji sont retirés du PDF. Les mots-outils filtrés couvrent le français, l'anglais, l'espagnol, l'allemand, l'italien et le portugais.

**Rapport d'appel « au cas où ».** Les exports PDF et ODT fonctionnent **même sans aucune transcription** : ils donnent alors un rapport d'appel (durée, participants, temps de parole mesuré au micro avec graphique) ; ils restent disponibles **après avoir quitté le vocal** (rapport du dernier appel, jusqu'au prochain). Dès que des phrases existent, le rapport s'enrichit des mots les plus dits, de l'activité et de la transcription complète.

**Trois formats d'export.** « 📄 Rapport PDF avec graphiques », « 📝 Rapport (.odt) » (même contenu, modifiable dans LibreOffice, Word, Google Docs ou Pages ; l'archive OpenDocument est écrite sans bibliothèque, les graphiques y sont des barres █ dans des tableaux) et « 💾 Texte (.txt) » ; « 📋 Copier le texte » met la transcription dans le presse-papiers.

**Limites :** elle repose sur la reconnaissance vocale du navigateur (Chrome, Edge et Safari ; absente de Firefox, où l'on voit quand même ce que disent les autres) ; sur Chrome et Edge, ce service envoie l'audio au fabricant du navigateur, ce que le panneau rappelle. La précision dépend du micro et de l'environnement. La transcription n'est conservée que dans la page (rien n'est stocké) et repart à zéro à chaque nouvel appel.

**Comment ça marche.** Les participants se relient **directement** entre eux en WebRTC (`peer.call` de PeerJS) : chaque joueur appelle chaque autre, l'audio ne passe par aucun serveur. L'hôte tient la liste des participants au vocal et la diffuse sur le réseau du jeu ; pour une paire de joueurs, celui dont l'identifiant est le plus petit appelle (jamais deux appels pour la même paire). Les appels coupés sont relancés automatiquement. PeerJS ne sert qu'à la mise en relation (son serveur public gratuit, déjà utilisé par le jeu) : **aucun serveur n'est à installer ni à payer**.

**Limites à connaître.**
- Il faut une page en **HTTPS** pour que le navigateur accorde le micro (GitHub Pages l'est ; `http://localhost` aussi).
- Jusqu'à **8 joueurs** par salle (limite du jeu) : chacun maintient jusqu'à 7 liaisons audio, ce qui reste léger pour de la voix.
- Sur des réseaux très restrictifs (certains réseaux d'entreprise ou d'école), la liaison directe peut échouer ; PeerJS fournit des relais publics gratuits mais leur disponibilité n'est pas garantie.
- Utilise un **casque** pour éviter l'écho. Sur iPhone, touche l'écran si le navigateur demande d'activer le son.
- La logique est testée avec un faux réseau (`tests/voicechat.test.js`), les statistiques et le PDF (`tests/transcript.test.js`) et l'interface dans un mini-DOM (`tests/browserglue.test.js`) ; un essai avec de vrais micros sur deux appareils reste à faire après chaque mise en ligne.

## 🛡️ Modération du chat

Chaque message est analysé **avant l'envoi** (côté joueur) **et à la réception** (côté hôte, qui fait foi). Un message interdit est supprimé instantanément, y compris chez les joueurs qui l'auraient déjà reçu.

**Messages d'une seule lettre** (« a », « k », « 5 », « a ! »…) : supprimés **automatiquement** — jamais envoyés, jamais affichés chez les autres, jamais comptés dans les statistiques ; l'expéditeur voit « 🗑️ Message d'une seule lettre supprimé automatiquement » et la règle vaut aussi à la réception (hôte et joueurs) et pour la modification d'un message. Les mots de 2 lettres (« ok », « si ») passent.

Détection notamment de :

- texte écrit **lettre par lettre sur plusieurs lignes** (`B` ⏎ `I` ⏎ `T` ⏎ `E`), même avec des lignes vides ou du texte autour ;
- lettres séparées par des espaces ou des symboles (`b i t e`, `b.i.t.e`, `b!i!t!e`) ;
- astuces classiques : accents, majuscules mélangées, lettres étirées (`biiiite`), leet (`p@ute`, `m3rde`), caractères de largeur nulle, lettres homoglyphes (cyrillique, grec, pleine largeur).

**Contournement par épellation (bannissement).** Envoyer un mot lettre par lettre (« b », « i », « t », « e » en quatre messages) ne trompe plus le filtre : l'hôte garde les « morceaux » (1 à 4 caractères) de chaque joueur pendant 5 minutes, même si d'autres messages sont intercalés (messages de l'hôte compris). Si les morceaux (espacés de moins de 2 minutes) forment un mot interdit (« b » « i » « t » « e », mais aussi « bit » + « e » ou « b » + « ite »), ou si le joueur envoie **3 lettres isolées différentes** en 5 minutes, il est **banni automatiquement** : ses morceaux disparaissent du chat de tout le monde, il est retiré de la partie, son pseudo et son identifiant sont refusés s'il tente de revenir (jusqu'à ce que l'hôte ferme la page), les autres joueurs sont prévenus et l'hôte retrouve la ligne dans son journal. **Deux lettres isolées différentes en 60 secondes** (« b » puis « i ») suppriment immédiatement la seconde (et la première) avec un avertissement ; la troisième lettre différente entraîne le bannissement. Trois lettres seulement 2 à 2 différentes (« a b a ») suppriment aussi le message avec un avertissement. Les nombres seuls (compte à rebours « 3, 2, 1 ») et les mots courts (« ok », « lol ») ne sont pas touchés ; une lettre isolée seule n'est pas une anomalie. Limites : un joueur banni peut revenir avec un autre pseudo ; des lettres espacées de plus de 3 minutes, ou réparties entre plusieurs joueurs, ne sont pas détectées.

Sanctions progressives par joueur : 1ᵉʳ message interdit → avertissement ; 2ᵉ → sourdine 1 min ; 3ᵉ → 5 min ; 4ᵉ et suivants → 15 min.
La sourdine se lève d'elle-même à la fin de sa durée (le joueur est prévenu) et le compteur repart à zéro après 10 minutes sans infraction. Le journal de modération est visible côté hôte.

Aucun filtre n'est parfait : le lexique est dans `js/moderation/lexicon.js`, facile à compléter.

## 📄 QCM à partir d'un cours

Bouton **« QCM depuis un cours »** sur l'accueil et dans le gestionnaire de questions :

**Une bonne réponse différente par question.** Le générateur n'utilise jamais deux fois la même bonne réponse dans un QCM (« Cellule » et « cellules » comptent pour une seule, accents et majuscules ignorés) et répartit les bonnes réponses sur les quatre positions (jamais trois fois de suite la même). Si le cours est trop court pour le nombre demandé, le jeu produit moins de questions et l'explique plutôt que de répéter les mêmes réponses — ajoute du texte pour en obtenir davantage. La même règle s'applique au mode IA.

**Jouer à plusieurs** : le bouton principal de la fenêtre d'options est **« 👥 Générer et jouer à plusieurs »** : il génère les questions, crée la salle avec le thème du cours seul (mode révision) et s'arrête dans le salon d'attente. Tu partages le **code** ou le **lien d'invitation** (« 🔗 Copier le lien d'invitation »), tes camarades rejoignent depuis n'importe quel appareil, puis tu lances la partie ; le **chat vocal** 🎙️ est disponible dans la salle.

**Jeu direct (seul)** : sur la fenêtre d'options, **« ▶️ Générer et jouer seul »** tire les questions du cours, les ajoute **toutes**, crée ta salle solo, ne garde que le thème du cours et lance la partie — **sans passer par la liste de relecture**. **« ✨ Générer et relire »** garde l'ancien parcours (décocher des questions avant d'ajouter) ; dans la relecture, la barre **« ▶️ Ajouter et jouer maintenant · 👥 Ajouter et réviser à plusieurs · ➕ Ajouter »** reste collée en bas de la fenêtre (plus besoin de défiler jusqu'au bout des 20 questions). Si la salle ne peut pas s'ouvrir (connexion), un bandeau rouge reste affiché jusqu'au clic sur OK.

1. choisis un **fichier** (voir le tableau), colle un **lien** ou colle le texte ;
2. donne un nom de thème et choisis le nombre de questions, **de 5 à 100** ;
3. vérifie l'aperçu (tu peux décocher des questions), puis ajoute au jeu : le thème est créé, sélectionné, et le nombre de manches réglé.

### Images du cours (PDF) — `js/qcm/images.js`
Pour un PDF, le jeu récupère les **images du cours** (schémas, photos, figures bitmap) et les **rattache aux questions** dont la phrase source se trouve sur la même page (3 images par page au plus, 12 au total, ≈ 640 px de large, compressées en JPEG). Les doublons, logos répétés, bandeaux et petites icônes sont écartés. Dans l'aperçu, chaque question concernée affiche sa miniature, et la case **« Inclure les images du cours »** permet de les retirer ; en partie, l'image s'affiche (agrandissable) avec la question, comme pour les questions avec image du gestionnaire. **Limites :** seules les images *bitmap* d'un PDF sont reprises (pas les figures vectorielles ni les images de Word / PowerPoint / ODP), et le mode IA n'en reçoit pas. Les tests utilisent pdf.js 6.x en local ; la page charge pdf.js 3.11.174 depuis cdnjs, dont l'extraction d'images n'a pas pu être exécutée ici (téléchargement bloqué).

### Formats acceptés

| Type | Formats | Comment c'est lu |
|---|---|---|
| Documents | **PDF**, **Word (DOCX)**, **ODT**, **RTF**, TXT, Markdown, JSON | sur ton appareil |
| Présentations | **PowerPoint (PPTX)**, **LibreOffice Impress (ODP)** — diapositives **et notes** | sur ton appareil |
| Tableurs | **Excel (XLSX)**, **ODS**, CSV / TSV | sur ton appareil |
| Livres / pages | **EPUB**, **HTML** enregistré | sur ton appareil |
| Sous-titres | SRT, VTT, SBV, ASS / SSA, LRC (les répétitions sont retirées) | sur ton appareil |
| **Audio** | **MP3, WAV, M4A / AAC, OGG / Opus, FLAC** | transcrit (voir ci-dessous) |
| **Vidéo** | **MP4, WebM, MOV, MKV** (piste son) | transcrit (voir ci-dessous) |
| **Liens** | page web, **Wikipédia**, fichier en ligne | voir ci-dessous |

**Pas de lecture directe, avec explication dans le jeu :** les anciens formats binaires (DOC, PPT, XLS : enregistre-les en DOCX / PPTX / XLSX), Pages / Keynote / Numbers, les images et les PDF scannés (il faudrait une reconnaissance de caractères).

**Canva, Google Slides / Docs / Drive, OneDrive, YouTube :** ces services ne laissent pas lire leur contenu depuis un simple lien (sinon n'importe quel site pourrait lire tes documents privés). Le jeu te l'indique et te dit quoi faire : pour **Canva**, *Partager › Télécharger › PDF* (ou PowerPoint) puis dépose le fichier ; pour Google, *Fichier › Télécharger* ; pour YouTube, télécharge le sous-titre ou l'audio. **Aucune connexion à ces comptes n'est faite.**

**Audio et vidéo → texte.** Deux voies :
- **Dans le navigateur** (par défaut, gratuit, rien ne quitte l'appareil) : le modèle de reconnaissance vocale Whisper (via transformers.js, chargé depuis jsDelivr) est téléchargé au premier usage (≈ 40 Mo en qualité rapide, ≈ 80 Mo en précise) puis gardé en cache. Compte **plusieurs minutes pour un cours d'une heure** ; il y a un bouton **Annuler** et une estimation du temps restant. Limites : 300 Mo et **90 minutes** par fichier. Le navigateur doit savoir décoder le codec (MP3, WAV, OGG, WebM : partout ; MP4 / AAC dépend du navigateur : si le son n'est pas lisible, convertis-le en MP3).
- **Par le serveur PHP** (optionnel) : plus rapide et plus précis. Voir « Configuration du serveur » ci-dessous.
Choisis la **langue** du cours (étape 4) : c'est le meilleur moyen d'améliorer la transcription. Relis toujours le texte et les questions : une transcription peut contenir des erreurs (noms propres, termes techniques).

**Liens.** Le jeu essaie d'abord de lire la page directement ; beaucoup de sites l'interdisent depuis un autre site (règle « CORS »). Dans ce cas : enregistre la page / imprime-la en PDF, copie-colle le texte, utilise le serveur PHP du jeu, ou coche l'option **« service de lecture externe »** (r.jina.ai : l'adresse de la page est alors envoyée à ce service tiers ; désactivée par défaut). Les pages qui se construisent en JavaScript ou réservées aux membres ne peuvent pas être lues.

Deux méthodes de génération :

- **⚡ Rapide** (par défaut, gratuit) : tout se passe sur ton appareil, rien n'est envoyé. Le générateur repère des définitions, dates/nombres et termes clés du cours et en fait des questions à 4 réponses. La qualité dépend fortement du texte : un cours bien rédigé (définitions, dates, chiffres) donne de bien meilleurs résultats qu'un diaporama de mots-clés. **Relis toujours l'aperçu.**
- **🤖 IA** (optionnel) : demande un serveur PHP avec une clé API Claude (voir ci-dessous). Les questions sont mieux formulées.

Les questions sont stockées dans le navigateur (`localStorage`) et ne sont utilisées que lorsque **tu** es l'hôte. Relancer le même cours remplace l'ancien lot au lieu de s'accumuler.

Pour lire PDF, DOCX, PPTX, ODP, ODT, XLSX, ODS et EPUB, la page charge pdf.js / JSZip depuis cdnjs à la demande (connexion requise à ce moment-là) ; le texte brut, le HTML, le RTF, les sous-titres et le texte collé n'en ont pas besoin. Si le chargement échoue et que `php/qcm.php` est disponible, l'extraction se fait côté serveur.

### Activer le mode IA (optionnel)

GitHub Pages **n'exécute pas PHP** : ce mode demande un hébergement PHP (≥ 7.4, extension cURL). Rien n'est écrit en dur dans le dépôt.

```bash
export ANTHROPIC_API_KEY="sk-ant-…"
export QCM_ACCESS_CODE="un-mot-de-passe"     # fortement recommandé
export ANTHROPIC_MODEL="claude-sonnet-5-5"   # facultatif
```

ou crée `php/config.local.php` (ignoré par git) :

```php
<?php return ['anthropic_key' => 'sk-ant-…', 'model' => 'claude-sonnet-5-5', 'access_code' => 'un-mot-de-passe'];
```

⚠️ Chaque génération IA consomme du crédit API et le texte du cours est envoyé à l'API. **Par sécurité, le mode IA, la transcription par le serveur et la lecture de liens par le serveur sont désactivés tant que `QCM_ACCESS_CODE` n'est pas défini** (sinon n'importe qui pourrait utiliser ton crédit ou ton serveur). Sans PHP, sans clé ou sans code, le jeu bascule simplement sur le mode rapide / la lecture dans le navigateur.

### Configuration du serveur : lecture de liens et transcription (optionnel)

`php/qcm.php` ajoute, si ton hébergement exécute PHP (cURL ; `ffmpeg` recommandé) :

- `?action=fetch` : lit une page web **côté serveur**, ce qui évite les blocages CORS du navigateur. Protection SSRF : seules les adresses http(s) publiques sont acceptées (adresses locales, privées, IPv6 non publiques et notations décimales / hexadécimales refusées), chaque redirection est revérifiée, l'adresse IP contrôlée est celle qui est utilisée, 8 Mo et 15 s maximum ;
- `?action=transcribe` : transcrit un audio / une vidéo avec une API compatible OpenAI (« Whisper »). Le son est découpé par `ffmpeg` en morceaux de 10 minutes (90 minutes maximum). Configuration : `STT_API_KEY` (obligatoire), `STT_API_URL` (défaut : API OpenAI), `STT_MODEL` (défaut `whisper-1`) — ou les clés `stt_key`, `stt_url`, `stt_model` de `php/config.local.php`.

Le fichier audio est alors **envoyé à ton serveur puis au service de transcription** que tu as choisi. Les deux actions **exigent** un code d'accès configuré ; sans lui, elles sont refusées et le jeu reste sur la voie « navigateur ».

## 🚨 Anti-triche

**Une infraction = quitter la page pendant une question** (changement d'onglet ou d'appli, perte du focus) avant d'avoir répondu.
Au plus une infraction par joueur et par question. C'est **l'hôte qui compte et décide** :

| Infractions du joueur | Conséquence |
|---|---|
| 1 et 2 | avertissement (aucune sanction) |
| plus de 2 (3ᵉ et 4ᵉ) | **malus** : −250 points et chrono réduit de 25 % pendant 2 questions (« Minuterie piégée ») |
| plus de 4 (5ᵉ) | **exclusion** : le joueur est retiré de la partie et attend la fin de celle-ci (un écran le lui explique), puis il est libéré pour la suivante |

Les autres joueurs sont prévenus. La question en cours ne bloque pas sur un joueur exclu. L'hôte peut désactiver l'anti-triche dans les réglages de la partie.
Les seuils sont dans `js/patches/039-v40-anti-triche.js` (`V40CheatPolicy`) et testés dans `tests/media.test.js`.

Limites, à connaître : la détection tourne **dans le navigateur du joueur** — quelqu'un de technique peut la contourner ou jouer sur un second appareil ;
l'hôte reçoit les avertissements et malus mais **ne peut pas être exclu** (la partie dépend de lui).

## 🖼️ Questions avec image ou vidéo

Dans le gestionnaire de questions, une question peut avoir un **média** : une image (lien `https://…` ou fichier envoyé, compressé automatiquement),
un lien **YouTube** (`youtube.com/watch`, `youtu.be`, `shorts`, `embed`… avec début optionnel `?t=1m30s`) ou, pour les questions générées, une illustration SVG.
Le média s'affiche au-dessus de la question chez **tous** les joueurs et un bouton **« Agrandir »** le passe en plein écran (Échap ou toucher pour fermer).
Il est conservé à l'export / import des questions.

- Les vidéos passent par `youtube-nocookie.com` dans un cadre isolé, construit à partir de l'identifiant (11 caractères) : aucun autre domaine n'est accepté.
- Une vidéo demande du temps : choisis un **chronomètre assez long**.
- Les images venant d'Internet doivent rester accessibles aux autres joueurs ; les images envoyées sont limitées à environ 170 000 caractères (stockage du navigateur).

Le thème intégré **🖼️ Questions en images** crée à chaque partie de petites scènes (personnes avec un pull, un pantalon ou un chapeau de couleur, formes, ballons, étoiles…).
Les réponses sont **calculées à partir de ce qui est dessiné** (`tests/visual.test.js` relit chaque dessin pour le vérifier). Ce sont des illustrations originales, en français.

Le thème **🚦 Code de la route en images** fonctionne de la même façon (≈ 110 questions par partie, nouveaux dessins à chaque partie) :
- **Panneaux** (≈ 26 : danger, interdiction, obligation, indication, stop, cédez le passage, route à priorité, limitations de vitesse) : « Que signifie ce panneau ? », famille, forme, vitesse, « Quel panneau signifie… ? » (4 panneaux A à D).
- **Feux tricolores** : que doit faire le conducteur selon la lampe allumée ?
- **Mises en situation** : intersection vue de dessus avec deux véhicules de couleurs différentes : priorité à droite, Stop, Cédez le passage, route à priorité (losange).
- **Conditions** : vitesse maximale selon la route (autoroute, route à chaussées séparées, agglomération) et la météo (sec / pluie).

Les thèmes **🏳️ Drapeaux en images** (30 drapeaux à bandes, croix nordiques, disques et croix suisse, sans armoiries) et **🕐 Lire l'heure** (horloge à aiguilles : heures pleines, quarts d'heure, puis toutes les 5 minutes) suivent la même règle ; `tests/images.test.js` relit les couleurs dessinées et l'angle des aiguilles.

### D'autres drapeaux et d'autres thèmes en images (`js/data/image-more.js`)
Huit thèmes de plus, dessinés par le jeu (SVG, aucune image extérieure) et régénérés à chaque partie :
- **🚩 Drapeaux du monde (suite)** — **51 drapeaux de plus** (Afrique, Amériques, Asie, Europe, Océanie : Sénégal, Canada, Brésil, Chine, Inde, Turquie, Royaume-Uni, Grèce, Australie…), schémas simplifiés sans armoiries. Trois types de questions : *À quel pays appartient ce drapeau ?*, *Quelle est la capitale du pays de ce drapeau ?* (sauf capitales ambiguës : Bolivie, Burundi, Israël, Afrique du Sud, Bénin) et *Lequel de ces quatre drapeaux (A à D) est celui de… ?*
- **🎼 Lire une partition** (nom d'une note en clé de sol, nombre de notes), **🎲 Dés et dominos** (somme, face opposée, total d'un domino), **🧭 Boussole et orientation**, **🌡️ Thermomètres**, **🔷 Solides et volumes** (nom, faces, sommets), **🏛️ Chiffres romains**, **📊 Lire un graphique** (barre la plus haute, valeur, total).
- La bonne réponse est calculée à partir des données qui servent à dessiner l'image ; `tests/more.test.js` la **relit dans le SVG** avec des tables indépendantes (noms, familles de couleurs de chaque drapeau, graduation du thermomètre, angle de la flèche, hauteur des barres…).

### Huit thèmes en images de plus (`js/data/image-v50.js`)
Dessinés par le jeu (SVG, aucune image extérieure) et régénérés à chaque partie, 196 questions par partie :
- **🔢 Compter les formes** (combien de cercles, carrés, triangles, étoiles ? de formes rouges, bleues… ?), **🎨 Couleurs & mélanges** (nom d'une couleur, rouge + jaune = ?), **⏰ Lire l'heure** (horloge à aiguilles, avec le piège des aiguilles lues à l'envers), **🧩 Suites logiques** (forme suivante, point suivant), **📐 Angles** (aigu, droit, obtus, plat ; mesure), **🪞 Axes de symétrie**, **🍕 Fractions en images** (disque et barre), **📍 Coordonnées** (lire un point, trouver un point).
- `tests/v50img.test.js` **relit chaque réponse dans le SVG** : éléments comptés, couleurs lues, angle des aiguilles, bras des angles mesurés, **axes de symétrie recalculés géométriquement** (réflexions qui renvoient la figure sur elle-même), parts coloriées, points de la grille.

### Des images dans tous les thèmes (`js/data/image-mix.js`)

Chaque thème reçoit, **en plus** de ses questions de texte (aucune n'est remplacée ni supprimée), quelques questions avec image — environ 12 % de la taille du thème, entre 3 et 8 — retirées au sort à chaque partie. Il y en a ≈ 700 en tout, sur les 157 thèmes :

- **Pictogrammes** pour ≈ 100 thèmes à contenu visuel (« Quel est cet animal ? », « Quel instrument ? », « Quelle pièce d'échecs ? », « Quel fruit ? », symboles de la météo, du corps humain, de l'espace…) et **devinettes en émojis** (films, Disney & Pixar, contes et fables, séries, mangas, Pokémon, Harry Potter). Les émojis s'affichent avec la police d'émojis de l'appareil du joueur, donc leur dessin varie légèrement d'un téléphone à l'autre.
- **Drapeaux, capitales, horloges, panneaux routiers** repris des générateurs existants pour Géographie, Pays, Europe, Afrique, Capitales, Drapeaux, Temps, Code de la route, Automobile…
- **Polygones, fractions coloriées et opérations affichées en grand** pour Géométrie, Mathématiques et Calcul mental.
- **Illustration d'ambiance** (l'émoji du thème sur un fond coloré) sur ≈ 8 % des questions des thèmes sans contenu visuel naturel (Histoire, Philosophie, Langues…). Elle est **purement décorative** : elle ne donne et ne contredit aucune réponse, et elle est retirée puis retirée au sort à chaque partie. Ce n'est pas une image propre à la question.

`tests/mix.test.js` relit chaque dessin (émoji, nombre de côtés, parts coloriées, opération, drapeau) et vérifie que la bonne réponse correspond, avec des tables indépendantes du générateur.

Les dessins sont des schémas simplifiés, pas des reproductions officielles des panneaux. `tests/road.test.js` relit chaque dessin (panneau, bras de l'intersection, lampe allumée, météo) et vérifie la bonne réponse indépendamment du générateur.

## 📊 Statistiques et graphiques

Le bouton **📊** (barre latérale, écran des résultats ou accueil) ouvre un tableau de bord. Pendant la partie, l'hôte note chaque réponse et envoie le journal à tous
les joueurs (même un joueur exclu) : tout le monde voit les mêmes chiffres. Onglets :

- **Vue d'ensemble** : chiffres clés, **évolution des scores** question par question, classement ;
- **Joueurs** : bonnes / mauvaises / sans réponse, temps de réponse moyen, plus gros gain ;
- **🏁 Classement** : une **image** du classement — **1er, 2e, 3e, 4e…** avec médailles, barres de score, écart et **flèches ▲ ▼** (places gagnées ou perdues) — à la **mi-partie**, à la **fin** ou **après n'importe quelle question** (boutons Début / Mi-partie / Fin, curseur, ◀ ▶). Le **code de la salle** est inscrit sur l'image : il est noté pour toutes les parties à plusieurs, y compris celles jouées à partir d'un cours (« 👥 Jouer à plusieurs »). 📋 copie l'image, ⬇️ PNG l'enregistre (filigrane comme pour les graphiques : sans filigrane réservé à l'hôte). Un tableau en dessous donne le **1er à la mi-partie et à la fin de chaque partie enregistrée**, avec un bouton pour afficher l'image de chacune. Le **PDF** contient aussi le classement à la mi-partie ;
- **Questions** : réussite par question, par thème, par difficulté, avec / sans média, questions les plus difficiles et les plus faciles ; ; 7 graphiques de plus : **réussite au fil de la partie** (début, milieu, fin), **bonnes / mauvaises / sans réponse par difficulté**, **temps moyen par thème**, **questions qui ont fait le plus réfléchir**, **questions qui divisent le groupe**, **plus faciles / plus difficiles que prévu** (écart à la moyenne de leur difficulté)
- **Détail** : qui a répondu quoi à chaque question ;
- **🏅 Mes records** : retrouvés grâce à ton prénom dans les 12 dernières parties gardées sur l'appareil — parties jouées et victoires, meilleur score, meilleure réussite, plus longue série, réponse la plus rapide, plus gros gain, réussite cumulée, et ton score partie après partie ;
- **Bonus / Malus** : pouvoirs utilisés (🎁 bonus pour soi, 💥 malus contre un adversaire), avec 7 graphiques — pouvoirs lancés par joueur, malus reçus (touchés / bloqués par un bouclier ou renvoyés), points gagnés et perdus grâce aux pouvoirs, bilan net au fil des questions, types de pouvoirs, **qui vise qui** (matrice lanceur × cible) et bonus / malus cumulés. Les pouvoirs spéciaux sans montant comptent dans les effectifs mais pas dans les points ;
- **Triche** : infractions par joueur et chronologie ;
- **Historique** : les 12 dernières parties (gardées dans le navigateur), réussite de chaque partie.

Chaque graphique se survole / se touche (infobulle), a une version **Tableau** et la légende masque ou affiche un joueur sans changer les couleurs des autres.
Les bonus et malus sont notés par l'hôte (évènement « v35Event ») et envoyés aux joueurs comme le reste du journal.
- **Analyses** (onglet dédié) : **course au classement** (place de chaque joueur après chaque question), **forme du moment** (% de bonnes réponses sur les 3 dernières questions) et **qui a mené la partie** (questions passées en tête, plus longue période en tête, nombre de changements de leader).
- **⏱️ Réactions** (onglet dédié des statistiques, et dans le PDF) : temps de réponse en profondeur — chiffres clés (**médiane**, moyenne, régularité ±, réponse la plus rapide / la plus lente, temps des bonnes contre les mauvaises), **temps de réaction question par question** (une courbe par joueur), **courbe de rapidité** (part des réponses données en moins de X secondes), **boîtes à moustaches** (plus rapide · 1ᵉʳ quartile · médiane · 3ᵉ quartile · plus lent, et tableau détaillé avec la **tendance** : accélère / ralentit), **rapidité contre précision** (nuage de points), **premier à répondre juste** (qui gagne le plus de questions de vitesse) et **temps moyen par difficulté et par thème**. Calculs dans `V40Analysis.reactionStats` (testés par `tests/reaction.test.js`).
- **✍️ Mots & lettres** (onglet dédié des statistiques, et dans le PDF) : un **rapport** (chiffres clés + phrases : lettre n° 1, mot n° 1, voyelles/consonnes, lettres jamais écrites, chat contre questions), le graphique des **lettres les plus écrites** (les 26 par défaut ou 10 ; ordre « du plus au moins écrit » ou **A → Z** ; accents ramenés à la lettre de base), **voyelles et consonnes**, les **mots les plus écrits** (Top 15 ou Top 30, hors mots courants « le, de, est… » sauf si tu affiches les « mots courants ») et un tableau **chat / questions**. Source au choix : **Tout**, **💬 Chat** ou **❓ Questions**. Bouton **⬇️ Rapport (.txt)** pour télécharger le rapport. Seuls des comptages sont conservés, jamais les messages ; les messages d'une seule lettre sont supprimés et ne comptent pas.
- **Copier-coller et enregistrer les graphiques** : chaque carte a un bouton **📋 Copier l'image** (le graphique est copié comme une image PNG, avec son titre, sa légende et le fond sombre comme à l'écran : à coller dans un message, un document, une présentation…) et **⬇️ PNG** (téléchargement). En vue « Tableau » (et pour la matrice « Qui a répondu quoi ? »), le bouton devient **📋 Copier le tableau** : texte à tabulations, à coller dans un tableur. Si le navigateur refuse l'accès au presse-papiers, l'image est téléchargée à la place. Tous les graphiques en barres partagent le même style que les courbes (grille, graduations, étiquettes ajustées).
- **Filigrane « qui-suis-je-officiel »** : toute image de graphique copiée (📋) ou téléchargée (⬇️ PNG) porte la signature du site en bas à droite et un motif diagonal très discret sur tout le graphique (pour qu'on ne puisse pas simplement rogner le bas). **Seul l'hôte de la partie** peut avoir les images sans filigrane : un bouton **💧 Sans filigrane / Avec filigrane** n'apparaît que chez lui (choix mémorisé, « sans » par défaut) ; les joueurs ne le voient pas et leurs images ont toujours le filigrane. L'appareil retient les parties qu'il a lancées comme hôte (`quizV40Hosted`), donc l'hôte garde ce droit aussi dans l'historique des 12 dernières parties. Limite assumée : le site n'a pas de serveur, la règle est donc appliquée dans le navigateur ; quelqu'un de très habile peut la contourner avec les outils de développement. Testé dans `tests/watermark.test.js`.
- **Même style partout** : toutes les cartes de graphique ont la même disposition que « Évolution des scores » (titre, explication, rangée de boutons Graphique / Tableau / Copier l'image / PNG, légende en haut, puis le graphique) ; tous les graphiques ont une grille fine, des graduations (entières pour les comptages), un titre d'axe et des valeurs écrites au bout des barres. Le PDF reprend l'axe gradué sous chaque graphique en barres.
- **Bonus / Malus** : la **roue** y figure aussi (tuile « tirages », carte « Roue des bonus / malus », bilans en points).

Le bouton **📋 Récap** copie un résumé prêt à coller dans un message (podium avec médailles, réussite du groupe, plus longue série, réponse la plus rapide, question la plus difficile).

Export **CSV** de toutes les réponses (compatible tableur) et export **📄 PDF**, au choix en **fond clair** (impression) ou en **fond sombre** (écran) via les boutons « 📄 PDF clair » et « 🌙 PDF sombre » : classement, **tous les graphiques de l'écran** en vectoriel (évolution des scores, course au classement, forme du moment, qui a mené, bonnes / mauvaises réponses, séries, temps, réussite par question, thème / difficulté, roue, malus reçus, points gagnés / perdus, bilan net, types de pouvoirs, **qui vise qui**, cumuls), grille joueurs × questions, détail de chaque question, infractions et tableau « Bonus et malus ». Seul l'historique multi-parties n'y figure pas (il n'est pas dans le journal d'une partie). Le PDF est généré dans le navigateur, **sans bibliothèque externe ni connexion**, en vectoriel (net à tout zoom, texte sélectionnable) ; les emojis, absents de la police intégrée, en sont retirés. Les deux palettes de séries sont validées pour leur fond et les daltoniens ; au-delà de 8 joueurs, les courbes montrent les 8 premiers arrivés et les autres figurent dans les tableaux.

Les journaux reçus par le réseau sont nettoyés et bornés avant usage (`V40Analysis.normalize`).

## 🗣️ Voix off et justifications

### Voix off (`js/voice/voice.js`)
Chaque question est **lue à voix haute** au moment où elle s'affiche, avec la synthèse vocale du navigateur (gratuite, sans compte, aucune donnée envoyée).
Le réglage est **personnel** (gardé dans le navigateur de chaque joueur) : bouton **🗣️** du dock →
- lire les questions à voix haute (activé par défaut) ;
- lire aussi les quatre réponses (« Réponse A : … ») ;
- lire l'explication après la réponse ;
- vitesse (lente → très rapide) et choix de la voix française s'il y en a plusieurs, avec un bouton « Écouter un exemple ».

La lecture s'arrête dès qu'on répond, quand la correction apparaît ou à la question suivante, et respecte le bouton « Son ON / OFF ». Les symboles sont dits en toutes lettres (« × » → « fois », « % » → « pour cent »…) et les emojis sont ignorés.
Le narrateur 🔊 existant (« Bonne réponse / Mauvaise réponse ») est inchangé. Si le navigateur n'a pas de synthèse vocale, le panneau l'indique. La qualité de la voix dépend de l'appareil.

### Justifications (`js/justif/justif.js`)
Après chaque réponse, une carte explique le résultat, selon le cas :
- **bonne réponse** : confirmation, phrase complète quand la forme de la question le permet (« Paris est la capitale de la France. »), explication propre à la question, taux de réussite des joueurs sur cette manche ;
- **mauvaise réponse** : ce qui a été répondu, la bonne réponse, pourquoi la réponse choisie ne convient pas (écart chiffré pour une date ou un nombre : « 3 ans trop tard »), **confusion repérée** quand la réponse choisie est la bonne réponse d'une autre question de la banque, et « À retenir » ;
- **temps écoulé** : la bonne réponse et son explication.

La carte est complétée environ une seconde plus tard avec les statistiques de la manche (« 1 joueur a trouvé la bonne réponse sur 2 »). Le texte est calculé à partir des données de la question : **la banque ne contient pas d'explication écrite à la main pour chaque question**, donc rien n'est inventé ; quand aucune phrase fiable ne peut être construite, la carte se limite à la bonne réponse, à la correction existante et à la statistique.

## 🕒 Horloge permanente (`js/clock/clock.js`)
L'heure **HH:MM:SS** (24 h, en gras) s'affiche **en bas à gauche, sur tous les écrans** : accueil, salons, question, correction, résultats, fenêtres ouvertes. Elle se place juste au-dessus du bouton « Son ON / OFF », ne capte jamais un clic et se recale sur le début de chaque seconde (et au retour sur l'onglet).
C'est l'heure **de l'appareil de chaque joueur** (pas une heure serveur : si l'horloge d'un téléphone est déréglée, elle l'est aussi à l'écran). Elle n'apparaît pas à l'impression.

## 🎁💥 16 pouvoirs de plus, écrans vert et rouge (`js/patches/041-v50-bonus-malus.js`, `css/v50.css`)
- **8 bonus** : 💰 Trésor (+350 tout de suite), 🍀 Chance (+500 ou +150), 💚 Soin (+2 de série), 😇 Ange (bouclier + 100), 🕰️ Horloge (+15 s), 🚀 Boost ×1,5 (2 questions), 🥇 Lingot (+300 sur la prochaine bonne réponse), 🌅 Phénix (retrouve sa meilleure série +1).
- **8 malus** : 👮 Amende (−300), 📳 Séisme (l'écran tremble), ⛓️ Boulet (−2 de série), 🦠 Virus (gains −15 %), 🌑 Éclipse (réponses cachées 3 s), 🕵️ Larcin (vole 200), 🌪️ Tempête (−3 s), ⚫ Trou noir (la prochaine bonne réponse ne rapporte rien).
- Ils passent par la même chaîne que les autres pouvoirs : bouclier, miroir et hérisson les bloquent ou les renvoient, deux malus actifs au maximum, pas plus de deux usages du même pouvoir.
- **Écran vert animé** (confettis, éclat, emoji qui rebondit) pour un bonus, **écran rouge animé** (secousse, éclair, vibration du téléphone) pour un malus : c'est la couleur du message affiché (`showPowerPanel`) qui décide. L'écran ne bloque jamais les clics (`pointer-events:none`), disparaît seul en 2,6 s et devient une simple apparition douce si l'appareil demande moins d'animations (`prefers-reduced-motion`).
- **Règlement détaillé** (`js/patches/042-v50-reglement.js`) : 13 articles en français, anglais et espagnol (déroulement, scores, séries, difficultés, pouvoirs, boucliers, roue, tricherie, chat et voix, filigrane…), construits à partir des vrais noms des pouvoirs.
- Tests : `node tests/v50.test.js`.

## 🏁 Classement à la moitié des questions (`js/patches/043-v51-mi-partie.js`, `css/v51.css`)
- À la **moitié des questions** (après la question ⌈n/2⌉ : 2 sur 4, 3 sur 5 ou 6, 5 sur 10, dès **4 questions**), le classement s'affiche **à tous les joueurs** : **1er, 2e, 3e, 4e…** avec médailles, barres de score, points et **flèches ▲ ▼** (places gagnées ou perdues depuis la question précédente) ; chacun voit sa ligne en violet (« toi »). Les égalités partagent le même rang (1er, 2e, 2e, 4e).
- Comme la roue, il s'intercale **entre deux questions** : l'hôte diffuse l'évènement `v51Half`, attend **7 secondes** (barre de temps), puis lance la question suivante. Un joueur peut le fermer (✕) pour lui seul ; il disparaît aussi tout seul. Une seule fois par partie, y compris pour une partie à plusieurs à partir d'un cours.
- **L'hôte choisit dans le salon d'attente** : « 🏁 Classement à la moitié » — *Affiché à tous (recommandé)* ou *Désactivé*.
- Les données reçues par le réseau sont **nettoyées** (taille, bornes, caractères de contrôle ; l'étiquette 1er / 2e est recalculée, jamais reprise) et affichées avec `textContent`, jamais en HTML. Le mouvement réduit (`prefers-reduced-motion`) est respecté.
- Le classement après **n'importe quelle question** reste disponible en image dans l'onglet **🏁 Classement** des statistiques.
- Tests : `node tests/half.test.js`.
node tests/teams.test.js                 # équipes : répartition, choix, chat d'équipe (relais, modération, anti-spam), bouton classement de l'hôte
node tests/poll.test.js                  # sondage éclair : brouillon, vote unique, résultats, données reçues, branchement
node tests/keys.test.js                  # raccourcis clavier de réponse

## 🏁 Montrer le classement à tous, quand l'hôte veut (`js/patches/043-v51-mi-partie.js`, `044-v52-equipes.js`)
- Pendant la partie, l'hôte a un bouton **🏁** dans la colonne de boutons à droite : un clic affiche le **classement du moment à tous les joueurs** (1er, 2e, 3e… avec ▲▼ depuis la dernière question, plus le classement des équipes en mode Équipes).
- Il **ne ralentit ni ne bloque la partie** : les questions continuent, chacun peut le fermer (✕), il disparaît seul après 10 secondes, et le fond reste cliquable. Un délai de 2,5 s évite les rafales ; le bouton n'existe que pour l'hôte et seulement une fois la partie lancée.

## 👥 Équipes : choix, répartition et chat d'équipe (`js/patches/044-v52-equipes.js`, `css/v52.css`)
S'appuie sur le mode de jeu **👥 Équipes** (`window.v9GameMode === "teams"`).
- **Les joueurs choisissent leur équipe d'un clic** dans leur salle d'attente (liste des équipes avec leurs membres, juste sous la liste des joueurs). Un joueur qui arrive est placé dans l'équipe la moins remplie.
- **L'hôte organise** : « 🔓 Les joueurs choisissent / 🔒 Équipes verrouillées », « 🎲 Au hasard » (réparti de façon équilibrée), « ⚖️ Équilibrer » (place seulement les joueurs sans équipe), une liste par joueur pour le placer, ✏️ renommer, ＋ ajouter une équipe (6 au plus). L'hôte peut déplacer tout le monde, même verrouillé ; plus rien ne change une fois la partie lancée.
- **Chat d'équipe** (bouton 👥, avec pastille de messages non lus) : seuls les coéquipiers reçoivent les messages. **L'hôte les reçoit tous pour modérer** — c'est écrit dans le panneau, pour les joueurs comme pour lui. Mêmes protections que le chat de la salle : filtre d'insultes, mots épelés sur plusieurs messages, message d'une seule lettre, avertissement puis sourdine, verrouillage, bannis, anti-spam (6 messages par 3 s).
- **Sécurité** : l'identité de l'expéditeur vient de la **connexion réseau**, jamais du contenu du message (avant, un invité pouvait déplacer n'importe quel joueur en se faisant passer pour lui) ; une équipe qui n'existe pas ne peut plus être créée par une demande ; tout ce qui est reçu est borné et affiché avec `textContent`.
- **Bug corrigé** : les listes déroulantes et le bouton ✏️ de l'ancien gestionnaire d'équipes de l'hôte ne marchaient pas (guillemets cassés dans leur HTML, « Unexpected end of input »). Ils sont remplacés par le panneau ci-dessus, l'ancien bloc est masqué.
- Tests : `node tests/teams.test.js`.

## 🏆 Trophées de fin de partie (`js/stats/analysis.js` → `awards`, onglet « 🏆 Trophées », bloc sur l'écran de fin)
- Des prix décernés d'après le journal de la partie, calculés chez chaque joueur : 🥇 Champion, ⚡ Éclair (bonne réponse la plus rapide), 🎯 Le plus précis, 🔥 Série en or (3 bonnes réponses d'affilée ou plus), 💥 Gros coup (plus gros gain sur une question), ✨ Sans faute, 🧗 Briseur de difficile, 🧐 Le plus réfléchi, 👑 Roi de la partie (le plus longtemps en tête), 🎢 Remontada (+2 places ou plus).
- Un trophée à égalité est partagé ; il n'est pas décerné quand il ne distingue personne (tout le monde à égalité, ou personne n'a assez joué). Le champion et le roi n'existent qu'à partir de 2 joueurs.
- L'écran de fin affiche les trophées et **« Tes trophées »** (retrouvés par ton prénom) ; un clic ouvre l'onglet détaillé. Ils sont aussi dans le **📋 Récap** copiable et dans les **PDF**.

- **🖼️ Ma carte de résultat** (en bas de l'onglet 🏆) : une image avec ton rang (« 2e sur 3 »), ton score, ta réussite, ta meilleure série, ta réponse la plus rapide, la courbe de ton score question après question et tes trophées. **📋 Copier l'image** ou **⬇️ PNG**. Elle porte le filigrane « qui-suis-je-officiel » ; seul l'hôte peut le retirer (comme pour les autres images).

## 🗳️ Sondage éclair de l'hôte (`js/patches/045-v53-sondage.js`, `css/v53.css`)
- Bouton **🗳️** de l'hôte : une question (3 à 100 caractères), 2 à 4 choix, durée 15 / 30 / 60 s, bouton « 👍 Oui / Non » pour aller vite.
- **Tout le monde vote d'un clic** (on peut changer d'avis jusqu'à la fin) et voit les barres bouger en direct. Résultats **anonymes** : on voit les totaux, jamais qui a voté quoi. L'hôte peut le terminer avant l'heure ; un joueur qui arrive en cours le reçoit avec le temps restant.
- Un joueur = un vote : l'identité vient de la **connexion réseau**, pas du message ; le vote d'un joueur parti ne compte plus ; au plus 4 mises à jour par seconde ; 3 s minimum entre deux sondages ; texte contrôlé par le filtre d'insultes ; tout est affiché en `textContent`.
- Tests : `node tests/poll.test.js`.

## ⌨️ Raccourcis clavier pour répondre (`js/patches/046-v53-raccourcis.js`)
Touches **1 2 3 4** (rangée du haut, pavé numérique, y compris clavier AZERTY sans Maj) ou **A B C D**. Une pastille rappelle la touche sur chaque réponse (masquée sur écran tactile). Rien ne se passe quand tu écris dans un champ (chat, sondage…), quand une fenêtre est ouverte, avec Ctrl / Alt / ⌘ ou touche maintenue. Tests : `node tests/keys.test.js`.

## 🏠 Salles : nom, mot de passe, places, verrouillage (`js/patches/047-v54-salles.js`, `css/v54.css`)
- Dans le salon d'attente, la carte **« 🏠 Ma salle »** de l'hôte règle : le **nom de la salle** (24 caractères, filtré comme le chat), le **nombre de places** (2 à 8, hôte compris, jamais en dessous du nombre de joueurs déjà là), un **mot de passe facultatif** (4 à 16 caractères ; vide = salle publique, 👁 pour le voir), **🔒 Verrouiller l'entrée** (plus personne ne peut rejoindre, on peut rouvrir), **📋 Copier l'invitation** (nom, code, lien et mot de passe si la salle est privée) et **🚪 Fermer la salle** (tout le monde est renvoyé à l'accueil avec un message).
- Côté invité : sur l'accueil, **« 🔒 Salle privée ? Entrer le mot de passe »** ; l'écran d'attente affiche la **fiche de la salle** (nom, 👥 3/8, 🔒 privée, ⛔ verrouillée, 🈵 complète) mise à jour en direct. Un refus (salle pleine, verrouillée, partie commencée, mauvais mot de passe, pseudo refusé) s'affiche **sur l'accueil**, sans fenêtre bloquante, et ouvre le champ du mot de passe quand il faut.
- Le mot de passe n'est comparé que par l'hôte, n'est **jamais diffusé** (la fiche de salle ne contient que « privée oui/non »), et 6 essais faux en 60 s bloquent les essais suivants. Il n'est pas enregistré sur l'appareil. Limite assumée : le site n'a pas de serveur ; c'est un verrou entre navigateurs, pas un coffre-fort.
- **↩️ Rouvrir ma salle** (accueil) : si ton navigateur plante ou si tu fermes la page par erreur, le bouton recrée la salle avec le **même code**, le même nom et le même nombre de places pendant 3 heures (jamais le mot de passe) ; les invités n'ont qu'à re-saisir le code. Si le code est encore occupé, un message te dit de réessayer dans quelques secondes. **🔄 Rejouer** chez l'hôte ramène aussi les invités à l'écran d'attente.
- **Délai de connexion** : « L'hôte ne répond pas » après 15 s au lieu d'attendre sans fin. Si **l'hôte disparaît en pleine partie**, les invités voient « 🚪 L'hôte a quitté la partie » avec un bouton de retour (avant : ils restaient bloqués sans rien voir).
- **Règles** : les invités voient « (2/3 ont accepté) » et, si l'hôte a perdu l'acceptation d'un joueur (reconnexion, fiche recréée), elle est renvoyée automatiquement.
- Tests : `node tests/rooms.test.js` (décisions d'entrée, mot de passe, essais limités, données reçues, branchement du code) et, avec Playwright, `node tests/e2e/rooms.e2e.js` (deux navigateurs, réseau simulé : salle privée, verrouillage, salle pleine, joueur refusé, usurpation, fiche truquée, fermeture, réouverture, hôte qui disparaît).
node tests/e2e/learn.e2e.js              # (facultatif, Playwright) nouveaux thèmes, partie « Trouve la différence », justification dans les journaux et le PDF

## 🏠 Places de 1 à 9 999 (∞) et nouveaux menus (`js/patches/047-v54-salles.js`, `048-v55-menus.js`, `049-v56-prereglages.js`, `css/v55.css`, `css/v56.css`)
- **Places au choix, de 1 à 9 999, ou ∞** (carte « Ma salle ») : boutons **−** / **+**, saisie directe et bouton **∞** (illimité). 1 place = partie solo (personne ne peut rejoindre). Le nombre de places ne tombe jamais sous le nombre de joueurs présents. La valeur par défaut reste 8. **Limite honnête :** « illimité » s'arrête à **9 999 joueurs** (plafond technique) ; c'est un **plafond de réglage, pas une garantie** : la partie tourne dans le navigateur de l'hôte, le site n'a pas de serveur et chaque joueur est une connexion directe vers l'hôte, donc la capacité réelle dépend de son appareil et de sa connexion (quelques dizaines de joueurs sont réalistes, au-delà c'est à tester). Une saisie plus grande est ramenée à 9 999 avec explication ; des avertissements apparaissent au-delà d'une trentaine puis de 200 joueurs. La limite de 8 joueurs qui existait dans le cœur du jeu est levée (`js/core/14-handle-data.js`), les statistiques acceptent jusqu'à 9 999 joueurs. Le chat vocal en maillage reste prévu pour de petits groupes.
- **🏠 Ma salle** (colonne de boutons à droite, aussi pendant la partie) : nom, code à copier, joueurs (rang, score, équipe, 👑 ; au-delà de 100 joueurs la liste est bornée à 100 lignes, la tienne toujours incluse, avec « … et N autres joueurs »), **expulsion** (hôte), verrou, nombre de places en direct, invitation, fermer la salle ou quitter.
- **⚙️ Réglages & aide** : taille du texte (80 à 160 %), moins d'animations et de flashs (les écrans vert / rouge deviennent un fondu doux, activé d'office si ton système demande moins de mouvement), pastilles de touches, annonces d'arrivée et de départ, aide qui décrit chaque bouton. Tout est mémorisé sur l'appareil ; « Échap » ferme un panneau.
- **➕ / ➖ Annonces** : « Bob a rejoint la salle » / « Bob est parti » pour tout le monde (désactivables).
- **🎮 Préréglages** (paramètres de l'hôte) : ⚡ Éclair (10 questions, 10 s), 🎯 Classique (15, 20 s), 🏃 Marathon (50, 20 s), 🧠 Réflexion (20, 30 s) en un clic ; **💾 Mémoriser ma config** puis **↩️ Reprendre ma config** (questions, temps, langue, thèmes cochés) d'une partie à l'autre.
- **Correctif :** les fenêtres de confirmation (expulser, fermer la salle, quitter) passent au-dessus des panneaux, du chat et du dock ; avant, leur bouton « Confirmer » pouvait être inclicable.
- Tests : `node tests/rooms.test.js`, `node tests/menus.test.js`, `node tests/presets.test.js` ; avec Playwright : `node tests/e2e/rooms.e2e.js` et `node tests/e2e/menus.e2e.js` (12 joueurs, expulsion, réglages après rechargement, préréglages, thèmes réellement joués).


## 🤝 Duels, 📌 Faits marquants et grandes salles (`js/stats/analysis.js` → `duels`, `facts`, `limitPlayers` ; onglets « 🤝 Duels » et « 📌 Faits marquants »)
- **🤝 Duels** : sur chaque question, un joueur devance un autre s'il a juste et que l'autre se trompe ou ne répond pas, ou si les deux ont juste et qu'il est plus rapide (même temps = égalité ; un joueur absent à la question ne dispute pas ce duel). L'onglet montre la **plus belle rivalité** (duel le plus serré, au moins 3 questions décisives et une victoire de chaque côté), la **plus grosse domination** (au moins 2 victoires d'avance sur 3 duels décisifs), le joueur **le plus souvent devant**, le bilan de chacun (V · N · D, % de duels gagnés), sa **bête noire** et son **souffre-douleur**, et jusqu'à 12 joueurs le tableau **face à face** complet.
- **📌 Faits marquants** : des phrases sur le déroulé de la partie : victoire au finish ou « du début à la fin », nombre de changements de tête, égalité ou écart au sommet, question la plus piégeuse / la plus facile, questions réussies par tous, « trou noir » (personne n'a trouvé), questions aux réponses les plus rapides / lentes. Un fait n'apparaît que s'il est réellement vrai pour la partie.
- **Grandes salles** : au-delà de 200 joueurs, les écrans de statistiques montrent les **200 meilleurs** du classement final (mention « Grande salle : N joueurs… » en haut) pour rester fluides ; les statistiques ne sont alors **pas diffusées aux invités** (une manche pèserait des milliers d'entrées par invité) : l'hôte garde tout (historique, CSV, PDF).
- Tests : `node tests/stats.test.js` (duels, faits, coupe des grandes salles — mutations vérifiées), `node tests/menus.test.js` (liste bornée) et, avec Playwright, `node tests/e2e/bigroom.e2e.js` (réglage jusqu'à 9 999, avertissements, panneau borné avec 160 joueurs, onglets, journal de 300 joueurs).

## ⚙️ Écran de configuration : résumé, difficulté, code à partager (`js/patches/050-v57-config.js`, `css/v57.css`)
- **Résumé en direct** (carte sous les réglages de l'hôte) : durée estimée de la partie (questions × temps + pauses), nombre de questions disponibles dans les thèmes cochés, langue, difficulté, et un avertissement si des thèmes cochés n'existent pas dans la langue choisie. En mode « toutes les questions » (999), la durée n'est annoncée que si le nombre de questions disponibles est connu et raisonnable.
- **Difficulté au choix** : boutons Facile / Moyen / Difficile / Impossible, cumulables (aucun bouton = toutes les difficultés). Le filtre s'applique à `getQuestionPool()` ; il est mémorisé sur l'appareil et le résumé montre ce qu'il reste de questions.
- **Code de configuration** `QSJ1.…` : « Copier mon code » encode manches, temps, langue, difficulté et thèmes (texte court, sans accent, lisible partout) ; « Appliquer ce code » le relit, le nettoie (valeurs bornées, thèmes inconnus ignorés) et recoche les thèmes. Un code invalide affiche un message sans rien changer.
- **Liste des langues réparée** : la liste « Langue des questions » est remplie à la création de la salle même si un script de correctif plante (chaque étape de création est isolée et l'erreur va dans la console), et une **auto-réparation** (chaque seconde) reconstruit une liste vide, des menus sans valeur ou une grille de thèmes vide. La cause exacte du menu vide vu en direct n'a pas pu être reproduite ; la création est durcie et la réparation couvre le cas.
- **Mémorisation du marathon** : le préréglage « toutes les questions » (999) est maintenant bien sauvegardé et restauré (il retombait à 100).
- Tests : `node tests/config.test.js` (code de config, filtres, durées, mutations vérifiées) et, avec Playwright, `node tests/e2e/config.e2e.js` (résumé, réparation, filtre de difficulté sur une vraie partie, code copié puis appliqué, anglais, création de salle avec script planté).

## 🗂️ Catégories et 🧬 Profils : graphiques plus poussés (`js/stats/analysis.js` → `categoryReport`, `playerProfiles` ; onglets dédiés des statistiques, et dans le PDF)
- **🗂️ Catégories** : catégories les mieux / moins bien réussies et les plus rapides / lentes, **résultats par catégorie** (bonnes, mauvaises, sans réponse), **vitesse contre réussite** (une bulle par catégorie), **difficulté de chaque catégorie**, **carte des forces** (réussite de chaque joueur dans chaque catégorie, ★ point fort, ▼ point faible) et **champion de chaque catégorie** (2 réponses minimum, égalités partagées). 12 catégories et 30 joueurs au maximum à l'écran.
- **🧬 Profils** : **vitesse contre précision** (un point par joueur, style 🚀 Machine / ⚡ Sprinter / 🧠 Réfléchi / 🐢 Prend son temps par rapport à la médiane du groupe), **indice de vitesse** (100 = médiane du groupe sur les mêmes questions), **régularité** (écart type des temps), et un tableau par joueur : style, réussite, temps moyen, 1ʳᵉ → 2ᵉ moitié de partie, point fort et point faible.
- Chaque graphique a sa version Tableau, l'infobulle, la copie en image et le PNG comme les autres, et les mêmes graphiques sont dans l'**export PDF**.
- Tests : `node tests/stats.test.js` (calculs, mutations vérifiées), `node tests/pdf.test.js` (un équivalent PDF pour chaque graphique d'écran) et, avec Playwright, `node tests/e2e/stats.e2e.js`.

## ✨ Outils de l'hôte : jamais jouées, difficulté progressive, thèmes favoris (`js/patches/051-v58-extras.js`, `css/v58.css`)
Une carte « ✨ Outils de l'hôte » s'affiche sous « Ta partie en un coup d'œil ».
- **🆕 Questions jamais jouées d'abord** : l'appareil de l'hôte retient les questions déjà posées (une question compte dès qu'elle est affichée, pas toute la partie en avance). Si assez de nouvelles questions existent pour la partie, seules elles sont tirées ; sinon (ou si tout a été joué) le lot complet est gardé, la partie reste jouable. La carte annonce « N déjà jouées · M jamais jouées sur T dans les thèmes cochés ». Bouton **🧹 Oublier les questions jouées**. La mémoire est plafonnée aux 40 000 questions les plus récentes et ne contient que des clés courtes (pas de texte).
- **📈 Difficulté progressive** : les questions de la partie sont rangées du plus facile au plus difficile (ordre aléatoire à l'intérieur de chaque niveau). Le rangement se fait au tirage, avant la première question.
- **⭐ Thèmes favoris** : **💾 Enregistrer ma sélection**, **⭐ Mes favoris** (recoche exactement ces thèmes, ceux qui n'existent plus sont ignorés) et **↔ Inverser** (coche les thèmes décochés et inversement).
- Les réglages et favoris sont gardés dans le navigateur. Tests : `node tests/extras.test.js` (clés, mémoire, tirage, tri, favoris — mutations vérifiées) et, avec Playwright, `node tests/e2e/extras.e2e.js` (vraie partie en 20 questions, mémoire des questions posées, tirage, oubli, favoris, inversion).

## 🔮 Pronostic, 🕳️ questions pièges et 13 pouvoirs de plus (`js/patches/052-v59-pouvoirs.js`, `053-v59-pronostic.js`, `css/v59.css`)
- **🔮 Pronostic de fin** : juste **avant la dernière question** (au moins 3 manches et 2 joueurs), une fenêtre de 15 s demande à chacun sa **place finale** (boutons 1 à N, ou une case numérique au-delà de 16 joueurs ; rappel de sa place du moment ; « Je ne parie pas » possible). Après la dernière question, le classement est établi (les ex æquo partagent la meilleure place) : **place exacte → score ×2**, **sinon → score ÷2** (arrondi vers le bas), **pas de pari → rien ne change**. Le résultat s'affiche chez tous (ta ligne en premier : pari, place réelle, score avant → après), puis l'écran final arrive avec les scores réglés — les statistiques, le podium et le PDF utilisent ces scores. Le pari d'un invité est rattaché à **sa connexion** (jamais à l'identifiant écrit dans le message) ; les résultats reçus sont bornés (60 lignes) et nettoyés.
- **🕳️ Question piège** : de temps en temps, une question est annoncée « piège » (bandeau + halo rouge) : **bonne réponse = points ×5**, **mauvaise réponse = −300 pts** (jamais sous 0). Jamais les 2 premières ni la dernière, jamais deux de suite, jamais sur une question en or, au plus 1 piège pour 5 questions. Fréquence réglable : rares (8 %), normaux (16 %), fréquents (30 %).
- Les deux se règlent dans « 🎮 Modes fun » du salon (cases cochées par défaut). Les règles détaillées (article 13, en français, anglais et espagnol) les expliquent.
- **13 pouvoirs de plus** (même chaîne que les autres : bouclier, Miroir, Hérisson, 2 malus actifs au maximum, rareté, « pas deux fois le même »). **Bonus** : 🎁 Cadeau surprise (+200 et +1 combo), 🎰 Machine à sous (+100 / +250 / +500 / +900), 🔭 Radar (+5 s par question, 2 q.), 💎 Rente (+100 par bonne réponse, 3 q.), 🦸 Rattrapage (15 % de l'écart avec le leader, de 150 à 900), 🪄 Magicien 🔵 (prochaine bonne réponse ×4), 🕊️ Trêve 🔵 (un bouclier neuf à chaque question, 3 q.). **Malus** : 💣 Mine (−300 s'il se trompe à la prochaine question), 🏷️ Dévaluation (sa prochaine bonne réponse rapporte moitié moins), 🎢 Montagnes russes (son combo tombe au hasard entre 0 et sa valeur), 🌫️ Brouillard (énoncé flou 4 s), 💀 Faucheuse 🔵 (−25 % du score, max 1 500), 🧛 Vampire 🔵 (tu lui voles 10 %, de 100 à 700).
- **Cases à cocher de « Modes fun » réparées** : sans style propre elles s'affichaient à la taille 0 (invisibles) ; elles sont maintenant bien visibles.
- Tests : `node tests/v59.test.js` (pouvoirs, mutations vérifiées), `node tests/predict.test.js` (classement, paris, règlement, résultat reçu du réseau, pièges, fréquences — mutations vérifiées) et, avec Playwright, `node tests/e2e/predict.e2e.js` (deux navigateurs, vraie partie : fenêtre de pari chez l'hôte et l'invité, paris reçus, règlement ×2 / ÷2 diffusé, écran final, piège ×5 / −300, pouvoirs dans les listes du jeu).

- **Écrans vert / rouge, contrôlés sur les 42 pouvoirs** : chaque bonus ou malus qui te touche affiche un **écran plein vert (bonus)** ou **rouge (malus)** pendant 2,6 s ; ce que tu lances toi-même (malus sur un adversaire) reste en jaune, sans écran. Série en fusion (🌋) donne bien l'écran vert. Trous comblés : la **Roue multiplicatrice** n'avait pas d'écran (maintenant vert), les **Armures** (Armure, Renaissance, Armure ×) étaient annoncées « BLOQUÉ ! » alors que ce sont des bonus (maintenant « BONUS »), le **Miroir** affichait ses écrans à l'envers (« RENVOYÉ ! » vert pour celui qui renvoie, « RENVOYÉ SUR TOI ! » rouge pour celui qui reçoit son propre malus), et le **pronostic** et la **question piège** n'avaient aucun écran (🔮 « PRONOSTIC JUSTE ! » vert / « PRONOSTIC RATÉ » rouge, 🕳️ « PIÈGE DÉJOUÉ ! » vert / « PIÈGE ! » rouge). Tests : `tests/v50.test.js` (règle de couleur), `tests/e2e/predict.e2e.js` (écrans du pronostic et du piège).
- **« Oublier les questions jouées » en pleine partie** : la question en cours ne se réinscrit plus toute seule dans l'historique (`tests/e2e/extras.e2e.js`).

## 📚 Thèmes de cours à part et 💰 justification des points (`js/patches/054-v60-cours-prives.js`, `js/justif/justif.js`)
- **Les thèmes issus d'un cours restent à part** : un thème créé depuis un cours (questions « qcm… » de « Mes questions ») n'apparaît **plus dans la grille des thèmes des salles normales**, ni dans leur tirage, ni dans « tout cocher » ou les thèmes au hasard. Il n'est visible que dans la **salle créée à partir d'un cours** (« ▶️ Jouer maintenant », « 👥 Réviser à plusieurs », ou un cours de la nouvelle liste **« 📚 Mes cours enregistrés »** de l'écran « Réviser à partir d'un cours ») ; en quittant la salle (retour à l'accueil) il est de nouveau caché et décoché. Un thème créé à la main, un thème mixte (cours + questions écrites à la main) ou un thème officiel ne sont jamais cachés. Rien n'est supprimé : tout reste géré dans « 📝 Mes questions ». Tests : `node tests/course.test.js` (mutations vérifiées) et `node tests/e2e/course.e2e.js` (salle normale → absent ; salle de cours → présent et seul coché ; accueil → caché).
- **Justification plus complète** : sous chaque réponse, un bloc **« 💰 Tes points »** donne le total gagné ou perdu sur la question (avant → après), le **calcul** (500 de base + vitesse + combo, × difficulté), puis ce qui a joué : question en or ×2, éclair ×1,5, chance +200, **piège** ×5 / −300, palier de série (+500 tous les 5), pénalité de 200 pts après deux mauvaises réponses (ou « pas de pénalité cette fois »), et **les bonus / malus de la manche** (reçu, lancé, bloqué, renvoyé par le Miroir, roue). Le journal de la manche arrive ~1 s après le résultat : le bloc complet s'affiche à ce moment.
- **Phrase absurde corrigée** : quand la bonne réponse est déjà une phrase (« Aucun, le Capricorne ne traverse pas l'équateur », « Oui », « Tous »…), la justification ne la glisse plus dans une phrase fabriquée (« …est Aucun, … ») et n'ajoute plus de « À retenir » qui répète la réponse. Tests : `node tests/justif.test.js`, `node tests/e2e/justif.e2e.js` (vraie partie, bonne puis mauvaise réponse).

## 📈 Statistiques : vrais graphiques pour les champions et la carte des forces, onglets qui restent visibles (`js/stats/stats.js`, `js/stats/charts.js`)
- **« Le champion de chaque catégorie »** : le bouton « 📈 Graphique » n'affichait qu'un tableau. C'est maintenant un vrai **graphique en barres** (réussite du champion dans chaque catégorie, son nom et son score écrits sur la barre, infobulle avec tous les ex æquo) ; le tableau reste dans « 🔢 Tableau ».
- **« Carte des forces »** : même chose. Vue **Graphique** : un joueur à la fois (liste « Joueur : »), une barre par catégorie, verte au-dessus de 50 %, rouge en dessous, ★ point fort / ▼ point faible. Vue **Tableau** : la carte de chaleur avec tous les joueurs.
- **Le choix « Graphique » ou « Tableau » est retenu** pour chaque bloc quand on change d'onglet ou que les statistiques se mettent à jour pendant une partie.
- **Barre d'onglets** : elle revenait toute à gauche à chaque clic, et l'onglet choisi (Catégories, Profils…) disparaissait hors de l'écran ; elle garde maintenant sa position et amène l'onglet choisi en vue. Le contenu du nouvel onglet s'ouvre toujours tout en haut.
- Tests : `node tests/e2e/stats.e2e.js` (graphiques réels, changement de joueur, mémoire du choix, barre d'onglets en fenêtre étroite — mutations vérifiées).

## ✉️ Envoyer les statistiques par e-mail (`js/stats/mail.js`, `js/stats/mail-config.js`, bouton « ✉️ E-mail » des statistiques)
Le jeu n'a **aucun serveur à lui** : deux façons de faire arriver les stats dans une boîte e-mail.

### 📨 « Envoyer maintenant » : le message arrive directement chez la personne
La page appelle le service d'envoi gratuit **EmailJS** (`https://api.emailjs.com`, 200 e-mails par mois dans l'offre gratuite) : tu saisis l'adresse, tu appuies sur le bouton, **le message arrive dans sa boîte** (sans ouvrir de messagerie). C'est la seule requête réseau du module, faite uniquement au clic ; seuls l'adresse et le message de statistiques sont transmis à EmailJS. Le message est **complet** (bilan perso, récap du groupe, trophées, code de salle) et n'a pas la limite de longueur d'un lien `mailto:`. Le PDF n'est pas joint (pièces jointes payantes chez EmailJS) : utilise « 📎 Avec le PDF joint ».

**Réglage, une seule fois (≈ 5 minutes, par l'organisateur du site)** — je ne peux pas créer le compte à ta place :
1. Crée un compte gratuit sur **emailjs.com**.
2. **Email Services → Add New Service** (Gmail, Outlook…) : connecte ta boîte (les e-mails partiront de cette adresse) ; note le **Service ID**.
3. **Email Templates → Create New Template** : *Subject* = `{{subject}}` · *To Email* = `{{to_email}}` · *Reply To* = `{{reply_to}}` · *From Name* = `{{from_name}}` · *Content* (mode HTML) = `<div style="font-family:Arial,sans-serif;line-height:1.5">{{{message_html}}}</div>` (trois accolades : le HTML est déjà échappé par le jeu). Note le **Template ID**.
4. **Account → General** : copie la **Public Key**. **Account → Security → Allowed origins** : n'autorise que le site (`shawwnyy.github.io`) pour que personne d'autre n'use ton quota.
5. Ouvre `js/stats/mail-config.js` sur GitHub et colle les 3 valeurs (`serviceId`, `templateId`, `publicKey`). Elles sont publiques par conception. Tous les joueurs peuvent alors utiliser « 📨 Envoyer maintenant ». Pour essayer avant, tu peux aussi les coller dans la fenêtre (« ⚙️ Activer l'envoi direct ») : elles sont alors gardées **sur cet appareil seulement**.

Garde-fous : une seule adresse (sans espace, virgule ni `? & # = : /`), au plus **1 envoi toutes les 20 s et 6 par heure et par appareil** (le quota gratuit est partagé), seul le message fabriqué par le jeu part (le joueur ne tape que l'adresse), HTML échappé, délai de 15 s, messages d'erreur clairs (clé, service ou modèle introuvable, site non autorisé, compte à reconnecter, quota, pas de connexion).

### Sans réglage : ta messagerie, Gmail, Outlook, partage du PDF
- **📧 Mon application de messagerie** : lien `mailto:` avec le message déjà écrit (**ton bilan perso** en premier, puis le récap du groupe) ; **Gmail** et **Outlook** : page « nouveau message » préremplie ; **📎 Avec le PDF joint** : menu de partage du téléphone avec le PDF (sur ordinateur : PDF téléchargé + e-mail préparé) ; **📋 Copier le message**, **👀 Voir le message**.
- Un lien `mailto:` est limité à ≈ 2 000 caractères (les émojis comptent double) : si le message est trop long, la ligne « trophées du groupe » puis la fin du récap sautent, ton bilan perso reste en haut, et le message complet est copié.
- « Retenir cette adresse sur cet appareil » (facultatif) la garde dans le navigateur, nulle part ailleurs.
- Tests : `node tests/mail.test.js` (adresses, liens, longueur, requête EmailJS, limites, messages d'erreur ; **le code n'appelle qu'`api.emailjs.com`** — mutations vérifiées) et, avec Playwright, `node tests/e2e/mail.e2e.js` (vraie fenêtre avec un faux service d'envoi : réglage, envoi, erreurs, limite, panne réseau, messagerie, Gmail, Outlook, PDF ; aucune requête hors EmailJS). L'envoi réel n'a pas pu être essayé sans ton compte EmailJS.

## 🔒 Corrections de sécurité de cette version
- Un joueur dont l'identifiant réseau est un mot réservé du langage (`__proto__`, `constructor`…) pouvait corrompre la liste des joueurs de tout le jeu : son arrivée est désormais ignorée, et le sondage comme les équipes ne reconnaissent un joueur que s'il existe vraiment dans la liste.
- **Usurpation d'identité** : l'hôte croyait l'identité écrite dans chaque message, donc n'importe quel invité pouvait répondre, écrire dans le chat, choisir un pouvoir ou accepter les règles **au nom d'un autre joueur**, ou envoyer une fiche truquée (`host: true`, « règles acceptées », score). Désormais l'identité vient **de la connexion réseau** pour tous les messages d'un invité, et la fiche du joueur est **reconstruite par l'hôte**.
- **Joueurs « fantômes »** : un joueur refusé (salle pleine, partie commencée) restait connecté, recevait toutes les diffusions et passait à l'écran d'attente dès qu'une place se libérait sans être dans la liste. Le refus déconnecte maintenant réellement la personne (même si son navigateur a une ancienne version de la page), et une connexion qui n'envoie jamais de demande est fermée au bout de 8 s.

## 🎡 Roue des bonus et malus (`js/wheel/wheel.js`)
Une roue tourne **entre deux questions**. **L'hôte choisit dans le salon d'attente (« 🎡 Roue des bonus / malus »)** : **moments fixes** (après la 3e, la 6e, la 9e… manche, par défaut), **moments aléatoires** (de 1 à 6 roues à des manches tirées au sort au début de la partie, non annoncées, jamais avant la 2e manche ni après la dernière, jamais deux de suite) ou **désactivée**. Le choix est gardé dans le navigateur de l'hôte et figé au début de la partie ; les joueurs le subissent comme le reste des réglages de l'hôte. Jamais après la dernière manche ; pas de roue dans une partie de 3 manches ou moins en mode fixe. **Chaque joueur tire sa propre case en même temps** : l'hôte tire au sort (8 cases, toutes équiprobables : la taille d'une case est sa vraie probabilité) puis diffuse le résultat ; chacun voit la roue s'arrêter sur SA case, puis la liste des résultats de tous. La question suivante démarre juste après (≈ 9,5 s).

| Case | Effet |
|---|---|
| 💎 +300 · 💰 +1000 (jackpot) | points ajoutés |
| ⚡ ×2 | points doublés sur la prochaine question |
| 🛡️ Bouclier | bloque le prochain malus |
| 💸 −200 · 💥 −500 | points retirés (jamais sous 0 : « rien à perdre » si le score est à 0) |
| 🏛️ −15 % | impôt de 15 % du score (arrondi vers le bas) |
| 💔 Série | série de bonnes réponses remise à zéro |

Un bouclier déjà obtenu annule le malus et se consomme. Les effets sont appliqués **uniquement par l'hôte** ; les joueurs ne font qu'afficher (messages réseau bornés et nettoyés). Chaque tirage est noté dans le journal de la partie (type `w_…`, le joueur est sa propre cible) : la roue apparaît donc dans l'onglet « Bonus / Malus » et dans le PDF, **comptée à part** des pouvoirs lancés / visés mais incluse dans les points gagnés / perdus et le bilan net.

## 📖 Nouveaux thèmes, « Trouve la différence » et justification des bonnes réponses dans les rapports

- **🔍 Trouve la différence** et **🧐 Trouve l'intrus** (`js/data/image-diff.js`) : deux images côte à côte dessinées par le jeu (SVG), une à trois choses changent
  (couleur, forme, taille, disparition, apparition) : « qu'est-ce qui a changé ? », « où ? », « combien de différences ? », « quelle forme ? ». Questions régénérées à chaque partie.
  Chaque question porte une explication. `tests/diff.test.js` relit la réponse dans le SVG (attributs `data-*`) et vérifie que chaque mauvaise réponse est fausse.
- **29 thèmes de questions** (la grille passe de 201 à 232 thèmes) : acronymes (courants, informatique, institutions, science et santé, SMS, sport, culture), **dactylographie**
  (bases et doigts, claviers AZERTY/QWERTY, raccourcis, vitesse de frappe, ergonomie, histoire de la machine à écrire, touches spéciales, accents, typographie, pangrammes),
  jeux de cartes, jeux de lettres, codes et alphabets, conjugaison, homophones, figures de style, proverbes, étymologie, prénoms, chiffres romains, statistiques, symboles chimiques.
  Les thèmes sans traduction restent masqués en anglais et en espagnol, comme les autres.
- **Bonne réponse + pourquoi dans les rapports** : `V43Justif.reportNote(q)` (`js/justif/justif.js`) choisit la meilleure justification (cours > explication de la question > phrase > « À retenir »).
  - PDF des statistiques : section **« Réviser : les bonnes réponses expliquées »** (bonne réponse, part des joueurs qui l'ont trouvée, pourquoi) ; le CSV gagne les colonnes `bonne_réponse` et `explication`.
  - « Rapport Qui suis-je N » de l'hôte (`js/patches/013`, colle `js/patches/055-v61-rapport-justif.js`) : ligne **« Pourquoi : … »** sous chaque question ; l'export de l'historique l'affiche aussi.
  - Le journal ne grossit que de ~400 caractères par question (réponse ≤ 100, explication ≤ 560 avec les ajouts « Ne confonds pas » / « même thème ») ; sans justification, rien ne change pour l'existant.

## 📚 Justifications pour apprendre, écran bonus/malus en grand, chrono après la lecture

- **📚 Carte « Justifications » sur l'écran final** (`js/patches/056-v62-justifications.js`, `css/v62.css`) : juste après le classement détaillé, UNE ligne par question de la partie
  (juste ✅, fausse ❌ ou sans réponse ⏱️), à ouvrir. Chaque ligne donne, même pour une bonne réponse : la bonne réponse, la phrase ou l'explication de la question, ce que tu avais répondu,
  un **« Ne confonds pas »** (ta mauvaise proposition est la bonne réponse d'une AUTRE question de la banque), un **« Repère »** pour les nombres, **une question voisine du même thème**
  avec sa réponse, et un mot d'encouragement. Filtres « Toutes / À revoir », « Tout ouvrir ». Tout vient de la banque : rien n'est inventé (`V43Justif.learn()`, `tests/justif.test.js`).
- La carte « Correction » entre les questions et les rapports (PDF « Réviser », CSV, « Rapport Qui suis-je N ») reprennent ces compléments.
- **Écran bonus / malus en grand** (`css/v62.css`) : plein écran **vert** pour un bonus, **rouge** pour un malus (violet si le malus est bloqué), énorme émoji, texte géant, un clic n'importe où le ferme.
- **Le chrono démarre après la lecture** (`js/patches/057-v62-lecture-chrono.js`, `V62Time`) : les réponses sont verrouillées 2 à 7 s selon la longueur de la question (1,5 s en mode 5 secondes) avec
  un bandeau « 📖 Lis la question… le chrono démarre dans N s » ; l'hôte fixe la durée (`readMs`) pour tout le monde et décale la fin de question d'autant. Les tours spéciaux (piège ×5, or ×2, éclair, chance) y sont annoncés en grand.
- **Temps restant visible après ta réponse** : le chrono continue de descendre (« Il reste N s pour les autres ») et les autres joueurs voient « Léo a répondu · il reste N s » (sans savoir quoi).
  Tests : `tests/readtime.test.js`, `tests/e2e/clock.e2e.js`, `tests/e2e/finaljustif.e2e.js`.

## 🎆 Feu d'artifice, rattrapage et fiches (`js/patches/058-v63-feux-artifice.js`, `js/justif/fiches.js`)

- **Bruit de feu d'artifice** à chaque réponse : sifflement qui monte → explosion sourde → crépitement, synthétisé par Web Audio (aucun fichier). **Bonne réponse** = tir complet en 2 bouquets ;
  **mauvaise réponse** = petit tir plus grave et plus court ; **fin de partie** = salve de 10 tirs + final de 3. Il respecte le bouton « Son ON/OFF ».
- **Étincelles** à l'écran (canvas, aucune interaction bloquée), **secousse** de l'écran et **vibration** sur une erreur. Le bouton **« 🎆 Effets ON/OFF »** (à côté du bouton Son) coupe les étincelles, la secousse
  et la vibration ; le système « moins d'animations » les coupe aussi. La recette sonore est pure et testée (`V63Fx.plan`, `tests/fireworks.test.js`).
- **Sur la carte « 📚 Justifications »** : **🔁 Refais tes erreurs** (mini-quiz sur tes questions ratées, réponses mélangées, explication à chaque réponse, feu d'artifice), **📤 Partager mon score**
  (🟩🟥⬜ façon Wordle + lien), **📋 Copier mes fiches** et **⬇️ Télécharger** (fiches de révision en .txt), **🎆 Feu d'artifice** (rejoue la salve), **🔊 Lire** (lecture à voix haute d'une question et de ses justifications).
  Logique pure dans `V63Fiches` (`tests/fireworks.test.js`) ; essais de bout en bout : `tests/e2e/fx.e2e.js` (compte les sons réellement créés) et `tests/e2e/finaljustif.e2e.js`.

## 🗣️ Voix grave, flammes, Vitesse / Bombe et variantes (`js/patches/059-v64-voix-grave.js`, `js/data/variants.js`, `js/patches/060-v64-variantes.js`)

- **Voix grave de l'annonceur** (synthèse vocale du navigateur, hauteur au minimum, débit lent, voix française masculine si le navigateur en a une), **calée sur le compte à rebours affiché** (`#v32Launch`, côté hôte comme côté invités) : « *La partie commence dans trois secondes.* » (juste avant le « 3 »), « *Deux.* », « *Un.* », « *Zéro.* », puis « *Bonne chance à toutes et à tous !* » ; la lecture de la 1re question vient ensuite. Elle annonce aussi « *Dernière question !* » et les questions spéciales, et se tait avec « Son OFF ». Le timbre dépend des voix installées sur l'appareil. Pour que le navigateur l'autorise, elle est « débloquée » au premier clic/toucher ; le bouton **Son ON** dit « Voix activée. » pour confirmer qu'elle marche ; la lecture des questions (`js/voice/voice.js`) attend la fin de l'annonceur au lieu de le couper.
- **Son, Effets et micro à droite** : les trois boutons sont regroupés dans une barre en bas à droite (`#v64Side`), à gauche de la colonne de boutons.
- **🔥 Flammes de série** : à 3, 5 puis 8 bonnes réponses d'affilée, l'écran de jeu s'enflamme (de plus en plus fort ; coupé par « moins d'animations »).
- **⚡ Question Vitesse** (le bonus de rapidité compte triple : +50 pts par seconde restante) et **💣 Question Bombe** (−400 pts si on se trompe ou ne répond pas, jamais sous zéro). Elles apparaissent côté hôte (case « événements » cochée), jamais dans les 3 premières questions ni deux spéciales de suite, et sont annoncées en grand + à voix haute.
- **🔁 Système de variantes** : pour étoffer les thèmes qui ont peu de questions, le jeu fabrique au chargement des questions **dérivées** de la banque (jamais d'invention de faits) — **inversées** (« Laquelle de ces questions a pour réponse « Paris » ? », avec trois autres questions du même thème qui n'ont pas cette réponse) et **duo** (« …laquelle de ces deux réponses est la bonne : « A » ou « B » ? »). Chaque thème est complété jusqu'à 200 questions au plus quand la banque le permet : **moyenne ≈ 141 questions par thème** (les 100 derniers thèmes passent d'environ 26 à 77). Ces questions portent `v64: true`, sont ajoutées à la fin de `QUESTIONS` (les index des traductions ne bougent pas), ne sont jamais citées comme « question voisine » dans les justifications, et un tirage de partie ne met jamais une question et sa variante dans les premiers tours (`V64Variants.spread`).
  Pour changer le plafond : `CAP` dans `js/patches/060-v64-variantes.js`.
  Tests : `tests/voice64.test.js`, `tests/variants.test.js`, `tests/readtime.test.js` (annonces), `tests/e2e/v64.e2e.js`.

## 👤 Profil : photo (téléphone et ordinateur), émoji, QR code (`js/patches/017-v18-profile-photo-patch.js`, `js/patches/061-v65-profil.js`, `js/invite/qr.js`, `css/v65.css`)

- **Photo de profil** (facultative) : « 🖼️ Galerie » / « Choisir une photo » (galerie ou fichiers, téléphone ou ordinateur), « 📷 Selfie » sur téléphone, glisser-déposer ou **Ctrl+V** sur ordinateur. Toutes les images courantes (JPEG, PNG, WebP, GIF, BMP, AVIF) jusqu'à 40 Mo ; HEIC/HEIF et SVG sont refusés avec un message. L'image est **réduite sur l'appareil** (160 px, ≈ 8 ko) puis **recadrée** (déplacer, zoomer, pivoter) avant d'être utilisée.
- **Mémorisée sur l'appareil** (navigateur : prénom, photo, émoji, clé `quizV65Profile`) ; « 🗑️ Oublier mon profil » efface tout. La photo n'est envoyée qu'aux joueurs de la salle (pair-à-pair).
- **Carte « Mon profil »** dans la salle d'attente et l'écran d'attente : changer ou retirer sa photo sans quitter. L'hôte peut toujours « Retirer la photo » d'un joueur.
- **Contrôles côté hôte** : JPEG / PNG / WebP en base64 uniquement (≤ 20 000 caractères), 40 joueurs avec photo au plus, un joueur ne peut changer que sa propre photo.
- **📱 QR code d'invitation** : bouton dans la salle ; générateur QR intégré (octets, correction M, versions 1 à 6 = 106 octets), aucun serveur.
- **Écran maintenu allumé** (API Wake Lock) pendant la salle et la partie ; messages clairs si le code de salle n'existe pas ou si le réseau est coupé.
- Tests : `node tests/qr.test.js` et, avec Playwright, `node tests/e2e/profil.e2e.js` (deux navigateurs, réseau simulé : grosse photo, recadrage, formats, mémoire après rechargement, photo de chacun visible chez tous, changement depuis la salle, usurpation et fiches truquées, QR, écran allumé, podium d'un joueur).

## 📅 Défi du jour, 🏅 carnet, 🌙 soirée, 📸 carte de score (`js/patches/062-v66-extras.js`, `css/v66.css`)

- **📅 Défi du jour (solo)** : bouton sur l'accueil. **Les mêmes 10 questions pour tout le monde**, calculées d'après la date (aucun serveur) : 3 faciles, 3 moyennes, 2 difficiles, 2 impossibles, 10 thèmes différents, réponses mélangées de la même façon pour tous. 20 s par question, 500 à 1 000 points selon la rapidité, touches 1 à 4 au clavier. **Un seul défi compté par jour** (ensuite : « Rejouer pour m'entraîner », qui ne compte pas), **série de jours d'affilée** 🔥, meilleur score, grille 🟩🟥🟨 et **partage** façon Wordle (partage du téléphone ou copie).
  Seules les questions « texte » officielles sont utilisées (ni images, ni variantes, ni langues étrangères, ni questions de joueurs).
- **🏅 Mon carnet** : XP, niveau (Curieux → Quizzeur → Expert → Maître → Légende → Mythique) et 15 badges (première victoire, podium, série de 5 / 10, sans-faute, hôte en or, soirée de folie, visage connu, semaine d'affilée au Défi…). Les points sont gagnés à chaque partie (40 + 15 par bonne réponse + combo + bonus de place) et à chaque Défi du jour. **Tout reste sur l'appareil** (clé `quizV66Carnet`) ; « Remettre à zéro » dans le carnet.
- **🌙 Classement de la soirée** : à partir de la 2e partie jouée dans la **même salle**, l'écran final cumule les points de chacun (et les victoires). Calculé par chaque appareil à partir des scores finaux, sans nouveau message réseau ; mémorisé le temps de l'onglet (`sessionStorage`), remis à zéro en changeant de salle ou avec « Nouvelle soirée ».
- **📸 Carte de score** : image PNG 1080 × 1350 (podium avec les **photos de profil**, ton rang, tes bonnes réponses, ton combo) à partager avec le menu de partage du téléphone, ou enregistrée dans les téléchargements sur ordinateur.
- Rien n'est retiré : les boutons s'ajoutent à l'accueil et à l'écran final.
- Tests : `node tests/v66.test.js` (46 vérifications : défi identique pour tous quel que soit l'ordre de la banque, niveaux, badges, soirée, noms hostiles) et, avec Playwright, `node tests/e2e/v66.e2e.js` (52 vérifications : défi complet au clavier et à la souris, temps écoulé, quitter, un seul défi par jour, série, vraie partie à 2, souvenirs, soirée, carte PNG).

## 💻 Logiciels, 📱 QR code et 🧰 menu « Plus » (`js/patches/063-v67-menus.js`, `css/v67.css`, `js/data/bank/211…221`)

- **11 nouveaux thèmes « logiciels et numérique »** (388 questions, 4 niveaux chacun, avec explication) : 🦈 Wireshark et analyse réseau, 📊 Excel et tableurs, 📽️ PowerPoint et présentations, 🎨 Canva et design graphique, ▶️ YouTube et vidéo en ligne, 📝 Word et traitement de texte, 💾 Logiciels et applications célèbres, 🎬 Photo, vidéo et audio numériques, 🛠️ Outils et réflexes de cybersécurité, 🪟 Windows, macOS et Linux, ☁️ Gmail, Google et Microsoft 365. Les faits datés ont été vérifiés (Shorts jusqu'à 3 minutes depuis octobre 2024, police par défaut d'Office passée de Calibri à Aptos…). Ils apparaissent automatiquement dans la grille des thèmes de l'hôte (la grille passe de 232 à 243 thèmes).
- **📱 Bouton QR code dans le menu de droite** (dock) : en salle, le QR du lien d'invitation avec le code de la salle, « Copier le lien », « Partager » (téléphone) et **« 🖥️ Grand écran »** (QR plein écran à projeter) ; sur l'accueil, le QR du site pour faire découvrir le jeu (uniquement sur le site en ligne, pas depuis un fichier local). Le **petit QR** apparaît aussi sous les joueurs dans « 🏠 Ma salle ».
- **🧰 Menu « Plus »** (nouveau bouton du dock) : 📱 QR code · 📅 Défi du jour · 🏅 Mon carnet · 🌙 Classement de la soirée (en salle) · 📚 **Thèmes et entraînement** · 🖥️ Plein écran · 🆕 Nouveautés.
- **📚 Catalogue des 243 thèmes** avec recherche (sans tenir compte des accents ni des majuscules) ; les nouveaux thèmes sont en tête avec l'étiquette « NOUVEAU ». Le bouton ▶️ lance un **entraînement solo de 10 questions** (du plus facile au plus difficile) sur le thème choisi : il ne compte ni pour la série du Défi du jour ni pour les XP, et se partage en texte.
- **V68 — menus lisibles** : le bouton 🧰 s'appelle maintenant « Menu » et s'ouvre en **grosses tuiles nommées** qui reprennent **tous** les boutons de la colonne de droite (Réglages et aide, Chat, Chat vocal, Statistiques, Voix off, Ma salle, Équipes, Meilleures parties…) plus de nouvelles actions : 🎲 Thème au hasard, 📋 Copier le code, 🔗 Copier le lien, 🔠 / 🔡 Taille du texte, 🏷️ Nommer les boutons, 🔄 Recharger le jeu. Un bouton « 🧰 Menu : QR code, thèmes, réglages… » est visible sur l'accueil. Les boutons ronds de droite reçoivent des **étiquettes** (affichées 9 secondes à la première visite, puis à la demande), et un **QR code est affiché directement dans la salle d'attente** (code, « Grand écran », « Lien »). Sur un écran court (≈ 400 px de haut) la colonne de droite ne se coupe plus en deux colonnes par-dessus le titre.
- Un seul panneau de droite est ouvert à la fois (réglages, ma salle, menu Plus…) ; Échap ferme le panneau ou le QR plein écran.
- Rien n'est retiré : tous les boutons et menus existants sont conservés.
- Tests : `node tests/v67.test.js` (29 vérifications : thèmes présents et complets, recherche, entraînement, classement de la soirée, liens) et, avec Playwright, `node tests/e2e/v67.e2e.js` (55 vérifications sur écran de téléphone : QR décodé depuis le lien de la salle, grand écran, petit QR de « Ma salle », catalogue, entraînement complet, classement de la soirée, aucune erreur JavaScript).

## ⚔️ Défi à un ami, ⚡ sprint, 🧠 révision, 🃏 fiches, 🥇 médailles, 🎓 diplôme (`js/patches/064-v69-modes.js`, `css/v69.css`)

- **⚔️ Défi à un ami (sans serveur, sans compte)** : tu joues 10 questions, puis tu envoies ton score par **lien ou QR code**. Ton ami ouvre le lien, reçoit **exactement les mêmes 10 questions** (tirées d'après une graine contenue dans le lien) et doit te battre ; il peut renvoyer une revanche. Le lien ne contient que la graine, le prénom (nettoyé : ni balise ni caractère d'adresse, 16 caractères), le score et une somme de contrôle ; si le jeu de l'ami n'est pas à jour (somme différente), il est prévenu et peut recharger.
- **⚡ Sprint Vrai / Faux** : 60 secondes, une réponse est proposée, tu dis si elle est vraie ou fausse (← / → ou F / V au clavier, balayage de la carte sur téléphone). Bonne réponse = 10 points + combo, erreur = −10 points et −4 secondes. Rang de la Tortue 🐢 à la Légende, record gardé sur l'appareil, partage du score.
- **🧠 Révision espacée (méthode Leitner)** : chaque question ratée (quiz du jour, entraînement, sprint, fiches, fin de partie multijoueur) est mémorisée sur l'appareil et revient **1, 3, 7 puis 21 jours** plus tard ; au bout de 5 réussites elle est « maîtrisée ». Le bouton « 🧠 Réviser » de l'accueil affiche le nombre de questions à revoir. 400 questions au plus.
- **🃏 Fiches de révision** : une question, on réfléchit, on retourne la fiche, puis « À revoir » ou « Je savais » (Espace pour retourner, ← / →). Disponibles par thème (🃏 dans le catalogue), au hasard ou sur les questions à revoir.
- **🎓 Certifications (V70-V71, pour TOUS les thèmes)** : chaque thème a **5 niveaux** selon ton **pourcentage de bonnes réponses** : **20 % (2/10) 🌱 Initié · 40 % (4/10) 📗 Apprenti · 60 % (6/10) 🎯 Confirmé · 80 % (8/10) 🎓 Expert · 100 % (10/10) 👑 Grand Maître**, quelle que soit la longueur : 5, 10, 15, 20… 50 questions ou « Toutes » les questions du thème (au moins 5 questions ; Expert et Grand Maître demandent au moins 10 questions ; un moins bon résultat ne fait jamais redescendre). Chaque niveau d'un thème vaut 1 point pour le **grade global** : 🔰 Débutant (0) · 🌱 Initié (6) · 📗 Apprenti (20) · 🎯 Confirmé (50) · 🎓 Expert (100) · 🏅 Maître (200) · 👑 Grand Maître (400) · 🌟 Légende vivante (800). En fin d'entraînement : échelle des 5 niveaux, niveau suivant à atteindre, message « Nouveau grade », **📜 certificat** (PNG 1600 × 1131, dès 2/10 ; « diplôme » dès 8/10) et partage « 🎓 Partager ma certification ». Écran **🎓 Mes certifications** (grade, effectifs par niveau, parcours par thème, « Passer une certification »), niveau affiché dans le catalogue des thèmes, boutons « 🏋️ Entraînement » et « 🎓 Certifications » sur l'accueil et dans le menu 🧰. Les anciens carnets sont repris : le niveau est déduit du meilleur score déjà enregistré.
- **🔢 Longueur de l'entraînement (V71)** : dans le catalogue des thèmes (et dans « Mes certifications »), choisis **5, 10, 15, 20, 25, 30, 35, 40, 45, 50 ou Toutes** les questions du thème (jusqu'à 300) ; le choix est mémorisé. L'échelle de fin d'entraînement affiche le score à atteindre pour chaque niveau (ex. 15/25 pour Confirmé sur 25 questions).
- **🏁 Certification de la partie (V71)** : à la fin de chaque partie (5 à 50 questions), une carte « 🎓 Ma certification de la partie » donne ton niveau (en %) et un bouton **📥 Télécharger mon mini certificat** : une image PNG (900 px de large) qui précise **ton nom, le nombre de questions, la date et l'heure, le résultat global, puis CHAQUE thème joué avec son score et son niveau** (8 thèmes au plus, puis « … et N autres thèmes »). Chaque thème joué au moins 5 fois dans la partie compte aussi pour sa certification. La « question impossible » bonus de fin de partie n'est pas comptée.
- **📜 Un certificat par thème (V71)** : dans « 🎓 Mes certifications », chaque thème certifié a son bouton 📜 (certificat dès 20 %, diplôme dès 80 %) qui indique le **thème, le score et la date du meilleur résultat**, au nom que tu saisis.
- **🥇 Médailles par thème** (entraînement de 10 questions) : bronze dès 5/10, argent dès 8/10, or pour 10/10 ; écran « 🗺️ Mes médailles » avec la progression sur les 243 thèmes et un bouton « Viser une nouvelle médaille ».
- **🎓 Diplôme** : dès 8/10 sur un thème, tu saisis ton prénom et tu télécharges (ou partages) un **diplôme PNG de 1600 × 1131 pixels** avec la mention (Bien, Très bien, Félicitations du jury).
- **🐛 Correctif lié** : le Défi du jour et le défi à un ami tirent maintenant leurs questions dans la **banque fixe** (`V35_BANK`) et non plus dans `QUESTIONS`, qui contient des questions tirées au hasard à chaque chargement (calcul mental, images, variantes) : sinon deux appareils pouvaient recevoir des questions différentes le même jour.
- Accès : accueil (🔥 Sprint, ⚔️ Défier un ami, 🧠 Réviser, 🃏 Fiches) et menu 🧰 → « 🔥 Nouveaux modes ». Pendant un quiz plein écran, la colonne de boutons ronds de droite est masquée pour ne plus recouvrir les boutons.
- Rien n'est retiré, aucune donnée ne quitte l'appareil, aucun service payant ni intelligence artificielle : tout est local.
- Tests : `node tests/v69.test.js` (74 vérifications : liens hostiles, graine, tirage identique quel que soit l'ordre, sprint, boîtes Leitner, médailles, certifications et grades, diplôme, banque fixe) et, avec Playwright, `node tests/e2e/v69.e2e.js` (64 vérifications sur écran de téléphone : sprint au clavier et au toucher, défi entre deux navigateurs avec les mêmes questions, lien hostile, révision, fiches, médaille, diplôme PNG).

## ➕ Ajouter des questions ou un thème

Un thème = un fichier `js/data/bank/NNN-nom.js` :

```js
V35_BANK["🎻 Mon thème"]=[
"f|La question ?|La bonne réponse|Faux 1|Faux 2|Faux 3",   // f = facile, m = moyen, d = difficile, i = impossible
];
```

Ajoute ensuite la balise `<script src="js/data/bank/NNN-nom.js"></script>` dans `index.html`, **avant** `999-register.js`.
La bonne réponse est toujours en premier dans le fichier : le jeu mélange les réponses à l'affichage.

Un 7ᵉ champ **facultatif** donne l'explication de la bonne réponse (elle s'affiche dans « Correction » et dans les rapports) :
`"m|Que signifie TVA ?|Taxe sur la valeur ajoutée|Faux 1|Faux 2|Faux 3|La TVA est un impôt sur la consommation."`

## 📚 Mode révision (QCM de cours) — `js/review/review.js`
Un QCM généré depuis un cours se joue « comme les parties d'avant » (combos, classement…) mais en **mode révision** :

- **pas de roue** des bonus / malus ;
- **que des bonus** : un combo ne propose que le bonus (la carte « Malus » est masquée) et **l'hôte l'impose** même si un joueur envoie autre chose ; la pénalité de −200 points après 2 erreurs d'affilée et la question « impossible » (÷4) sont aussi désactivées ;
- **justification détaillée** à chaque réponse, tirée du cours : le **passage** (la phrase source et ses voisines du même paragraphe) avec la bonne réponse surlignée, la **page** et le titre du cours (PDF), l'écart chiffré si les réponses sont des nombres, **pourquoi ta réponse ne convient pas** (« ne figure pas dans ce passage » / « apparaît dans le passage mais ne répond pas à la question »), et un conseil « À réviser : page N ». La voix off lit la phrase du cours. Cette justification s'affiche pour toute question issue d'un cours, même hors mode révision.

**Réviser à plusieurs** : **« 👥 Ajouter et réviser à plusieurs »** (ou « 👥 Réviser à plusieurs » après l'ajout) crée la salle, ne garde que le thème du cours, règle les manches… et **ne lance pas** la partie : tu donnes le code à tes camarades, ils rejoignent depuis l'accueil, puis tu lances. Tout le monde reçoit les mêmes questions une par une, avec le mode révision (bonus seulement, justification détaillée du cours) et le classement de la salle.

**Jouer tout de suite** : à la fin de la génération, **« ▶️ Ajouter et jouer maintenant »** (ou « ▶️ Jouer maintenant » après l'ajout) crée une salle solo, ne garde **que le thème du cours**, règle le nombre de manches sur le nombre de questions ajoutées et lance la partie : les questions arrivent **une par une**, avec le mode révision automatique. (Nécessite la connexion au serveur PeerJS, comme toute salle.)

Réglage de l'hôte dans le salon (« 📚 Mode révision ») : **Automatique** (par défaut : révision si *toutes* les questions de la partie viennent d'un cours), **Activé** ou **Désactivé**. La décision est prise au début de la partie puis diffusée aux joueurs. Le passage est enregistré avec chaque question (≈ 700 octets) ; les questions générées avant cette version n'ont pas de passage et gardent la justification habituelle. Les modes de jeu explicites (Survie, etc.) ne sont pas modifiés. Pas de page affichée pour un cours qui n'est pas un PDF.

## ✅ Tests

```bash
node tests/moderation.test.js            # cas à bloquer / cas légitimes
node tests/qcm.test.js                   # générateur et lecture des fichiers de test
node tests/bank.test.js                  # valide toutes les questions (format, doublons, réponses ambiguës)
node tests/fireworks.test.js            # recette du feu d'artifice, gerbes, fiches (partage, copie, rattrapage)
node tests/readtime.test.js              # temps de lecture avant le chrono, « X a répondu · il reste N s »
node tests/diff.test.js                  # « Trouve la différence » / « Trouve l'intrus » : réponses relues dans le SVG, mauvaises réponses vérifiées fausses
node tests/bank.test.js "Football|Chess"   # ne valider que certains thèmes (expression régulière)
node tests/media.test.js                 # liens YouTube / images, filtrage SVG, politique anti-triche
node tests/visual.test.js                # chaque question en image est cohérente avec son dessin
node tests/road.test.js                  # code de la route en images : chaque réponse est recalculée en relisant le dessin
node tests/images.test.js                # drapeaux et horloges : la réponse est relue sur le dessin (couleurs, angle des aiguilles)
node tests/more.test.js                  # 8 nouveaux thèmes en images : 51 drapeaux (couleurs), notes, dés, boussole, thermomètre, solides, chiffres romains, graphiques — réponse relue sur le dessin
node tests/chat.test.js                  # chat : messages d'une seule lettre supprimés (envoi, relais de l'hôte, réception, modification)
node tests/watermark.test.js             # filigrane des images de graphiques : forcé pour les joueurs, au choix pour l'hôte
node tests/v50.test.js                   # 16 nouveaux pouvoirs (effets exacts, bouclier, plafonds), écrans vert / rouge, règlement FR / EN / ES
node tests/v50img.test.js                # 8 thèmes en images de plus : chaque réponse relue dans le SVG (heure, angles, symétrie, fractions, coordonnées…)
node tests/half.test.js                  # classement à la moitié : moment, rangs et égalités, flèches, données reçues, enchaînement de l'hôte (minuteries simulées)
node tests/mix.test.js                   # images dans tous les thèmes : chaque réponse est recalculée en relisant le dessin
node tests/stats.test.js                 # calculs de statistiques, historique, CSV, journaux malveillants
node tests/pdf.test.js                   # export PDF clair / sombre : structure du fichier, métriques, caractères, pagination, un équivalent PDF pour chaque graphique d'écran
node tests/qcmimages.test.js             # images du cours : rattachement aux questions, doublons, plafonds, tri des figures
node tests/wheel.test.js                 # roue : moments de déclenchement, effet exact de chaque case, bouclier, plafonds, équiprobabilité, messages réseau
node tests/voicechat.test.js             # chat vocal : qui appelle qui, annuaire de l'hôte, départs, arrivées tardives, coupures, messages invalides (faux réseau)
node tests/transcript.test.js            # transcription : mots les plus dits, statistiques, générateur de PDF (structure xref, pages, accents, emoji, cas limites)
node tests/browserglue.test.js           # chat vocal + lien d'invitation exécutés dans un mini-DOM (bouton, panneau, handleData, resetConnection, XSS)
node tests/invite.test.js                # lien d'invitation : lecture et construction de ?room=123456
node tests/review.test.js                # mode révision : décision automatique, bonus imposé, passage du cours, justification détaillée, leçons piégées
node tests/reaction.test.js              # temps de réaction : médiane, quartiles, régularité, tendance, premier à répondre juste, courbe de rapidité, groupes, robustesse
node tests/text.test.js                  # lettres et mots les plus écrits : découpage, comptages du chat (bornés, sans message en clair), sources, mots, rapport (phrases, .txt) courants, PDF clair / sombre
node tests/clock.test.js                 # horloge : format HH:MM:SS recalculé autrement (20 000 dates, changements d'heure), recalage sur la seconde
node tests/justif.test.js                # justifications (bonne / mauvaise / temps écoulé, écarts, confusions, HTML échappé) et texte lu par la voix off
node tests/rooms.test.js                 # salles : décisions d'entrée, mot de passe et essais limités, places, données reçues, identité des invités, refus propres
node tests/menus.test.js                 # menus : réglages bornés, annonces d'arrivée / départ, classement des joueurs du panneau
node tests/presets.test.js               # préréglages : valeur la plus proche, tirage sans remise, configuration mémorisée nettoyée
node tests/config.test.js                # écran de configuration : code QSJ1, filtre de difficulté, durée estimée, résumé
node tests/extras.test.js                # outils de l'hôte : questions jamais jouées, tri progressif, thèmes favoris et inversion
node tests/v59.test.js                   # 13 pouvoirs de plus : effets exacts, plafonds, Mine, Trêve, Magicien
node tests/predict.test.js               # pronostic de fin (classement, ×2 / ÷2) et questions pièges (×5 / −300, fréquence)
node tests/e2e/menus.e2e.js              # (facultatif, Playwright) menus et préréglages de bout en bout
node tests/e2e/bigroom.e2e.js            # (facultatif, Playwright) places jusqu'à 9 999, panneau borné, onglets Duels / Faits marquants, journal de 300 joueurs
node tests/e2e/config.e2e.js             # (facultatif, Playwright) résumé, auto-réparation des listes, difficulté sur une vraie partie, code de config, anglais
node tests/e2e/stats.e2e.js              # (facultatif, Playwright) onglets Catégories et Profils avec une partie de démonstration
node tests/e2e/extras.e2e.js             # (facultatif, Playwright) vraie partie : difficulté progressive, mémoire des questions, favoris
node tests/e2e/predict.e2e.js            # (facultatif, Playwright) deux navigateurs : pari avant la dernière question, règlement, piège ×5, nouveaux pouvoirs
node tests/e2e/rooms.e2e.js              # (facultatif, Playwright) salles de bout en bout dans deux navigateurs avec réseau simulé
node tests/qr.test.js                    # QR code d'invitation : format, correction d'erreur, texte relu à l'identique
node tests/v66.test.js                   # Défi du jour (identique pour tous), niveaux, badges, classement de la soirée
node tests/e2e/profil.e2e.js             # (facultatif, Playwright) photo de profil (téléphone / ordinateur), recadrage, mémoire, salle, sécurité, QR, écran allumé
node tests/e2e/v66.e2e.js               # (facultatif, Playwright) Défi du jour, carnet, souvenirs de partie, soirée, carte de score
node tests/v67.test.js                   # thèmes « logiciels », catalogue et recherche, entraînement, liens de partage
node tests/e2e/v67.e2e.js               # (facultatif, Playwright) dock : QR code, menu Plus, grand écran, thèmes, entraînement, soirée
node tests/v69.test.js                   # défi à un ami (liens, graine), sprint Vrai / Faux, révision espacée, médailles, diplôme, banque fixe
node tests/e2e/v69.e2e.js               # (facultatif, Playwright) défi entre deux navigateurs, sprint, révision, fiches, médaille, certifications, certificat et diplôme PNG
node tests/e2e/v71.e2e.js               # (facultatif, Playwright) entraînement sur 5 à 50 questions, vraie partie de 5 questions, mini certificat de partie, certificat par thème
node tests/e2e/v69game.e2e.js           # (facultatif, Playwright) partie de 5 questions avec une erreur : carte de certification, mini certificat, thèmes comptés
NODE_PATH=<dossier de jszip> node tests/formats.test.js   # PPTX, ODP, XLSX, ODS, EPUB, RTF, HTML, sous-titres, liens (fichiers réels de tests/fixtures)
```

Les parcours complets (navigateur, import de chaque format, audio avec un modèle simulé, liens, serveur PHP avec faux services) ont été vérifiés avec Playwright pendant le développement ; les scripts ne sont pas dans le dépôt.

**Ce qui n'a pas pu être testé de bout en bout :** le téléchargement réel du modèle Whisper depuis Internet (testé avec un modèle simulé), la transcription par un vrai service payant (testée avec un faux serveur), la lecture de vrais sites web (testée avec des sites simulés) et les liens Canva / Google / YouTube (volontairement non lus).

Le validateur détecte les erreurs de format, les doublons exacts et les réponses incohérentes ; il ne vérifie pas
l'exactitude factuelle des questions.

## ❤️ Contribuer

Les corrections de questions, nouveaux thèmes et mots à modérer sont les bienvenus. Amuse-toi bien ! 🎉
