# Progression – Scan Tableau

## État au 22 novembre 2026

Le dossier était vide à l'ouverture de la session. Les consignes reçues sont conservées dans `AGENTS.md`. L'utilisateur a confirmé que son message initial fait foi pour la phase 1 ; il est enregistré dans `CAHIER_DES_CHARGES.md`.

Le découpage ci-dessous reprend le périmètre explicite du cahier des charges confirmé. Aucune phase suivante ne sera engagée sans validation.

## Initialisation

- [x] Conserver les consignes, créer l'arborescence demandée et initialiser Git.
- [x] Lire le cahier des charges complet, ou obtenir la confirmation que le message initial fait foi pour la phase 1.

## Phase 1 – Collecte

- [x] Créer le socle PWA en modules ES : manifeste, service worker, ressources locales et disponibilité hors ligne.
- [x] Implémenter l'import et l'entrée caméra native, en conservant l'original et sa pleine résolution. Import vérifié dans Chrome ; caméra physique à essayer lors de la recette terrain.
- [x] Afficher les limites de netteté et permettre le cadrage de la photo (estimation et image uniforme vérifiées dans Chrome).
- [x] Redresser la perspective à partir de coins corrigibles par l'utilisateur (homographie, coins invalides et conservation des pixels vérifiés).
- [x] Proposer les rangées par contraste et permettre leur correction manuelle ; deux bandes du dessin annoté correctement proposées, fond uniforme sans proposition.
- [ ] Vérifier et compléter le repérage des rails DIN sur des photos réelles. L'heuristique livrée propose des bandes d'appareils et ne localise pas un rail masqué.
- [x] Calibrer l'échelle modulaire (18 mm) et corriger les séparations au demi-module (nombre de modules explicitement confirmé par l'utilisateur).
- [x] Découper les appareils en vignettes PNG pleine résolution (dimensions, jointures et modifications manuelles vérifiées sur le dessin annoté).
- [x] Saisir, corriger et valider humainement les étiquettes, avec provenance et confiance explicites. Une modification retire immédiatement la validation ; les valeurs illisibles restent « inconnu ».
- [x] Conserver les séances, photos, vignettes et validations dans IndexedDB (transaction atomique, Blobs, réouverture de la base et restauration après rechargement vérifiés dans Chrome).
- [x] Exporter un lot ZIP avec les vignettes PNG et `labels.json` conforme aux champs demandés ; seules les validations humaines sont exportées, y compris pour plusieurs photos d'une même séance.
- [x] Vérifier le parcours sur le dessin annoté dans Chrome, le regroupement de séance et le fonctionnement hors ligne.
- [ ] Faire la recette sur photos réelles et appareils cibles : caméra, orientation EXIF, Chrome Android, Safari iOS, installation PWA et moins de 5 s par rangée de 13 modules.
- [x] Présenter le bilan de livraison et s'arrêter pour revue, sans engager la phase 2. La phase 1 reste ouverte pour les deux tâches terrain ci-dessus.

## Vérification et limites

- Tests : 11 tests Node réussis et 6 contrôles image/données dans Chrome. Parcours d'interface vérifié : redressement, modification des limites et séparations, 17 vignettes, validation, invalidation lors d'une correction, ZIP de deux photos d'une séance, restauration des deux photos, puis rechargement réseau et cache HTTP coupés et ouverture d'une collecte sauvegardée. Aucun débordement horizontal à 390 px.
- Sur le dessin 720 × 520, 17 vignettes ont été créées en environ 0,01 s sur ce PC ; cette mesure ne permet pas de conclure sur des photos haute résolution ni sur les téléphones cibles.
- Le ZIP téléchargé a aussi été ouvert avec le lecteur ZIP .NET de Windows. Les tests vérifient les CRC, offsets du répertoire central, champs français, UUID distincts, séance commune, marquages corrigés et filtrage des validations.
- Fragilités : propositions par contraste à confirmer, rails physiques non localisés, netteté seulement estimée, mémoire des grandes images non évaluée sur mobile. Aucun OCR ni modèle n'est intégré à la collecte manuelle.
- Initialisation vérifiée : présence des 14 dossiers demandés, dépôt Git créé et dossier `shared` vide. Les essais photo ne s'appliquent pas à cette tâche d'initialisation.
- Un dessin synthétique annoté a été ajouté dans `tests/photos` pour tester les calculs. Aucun corpus de photos réelles n'a été fourni ; aucune qualité de reconnaissance ni de segmentation en conditions réelles ne peut être attestée.
- Aucun module Electracé n'a été fourni. `shared` reste vide ; aucune copie ni modification de ses modules n'est autorisée par défaut.
- Aucune dépendance n'a été ajoutée et aucune donnée n'a été transmise à un service externe.
- Les tâches fonctionnelles ne doivent être cochées qu'après leurs vérifications, dont les essais pertinents sur `tests/photos`.

## Extension autorisée – serveur PC et GitHub Pages

L'utilisateur a autorisé le moteur Python local et choisi `Michto-p/scanTab`. Cette extension ne clôt pas les essais terrain de phase 1 et ne lance pas la phase réglementaire.

- [x] Recevoir les ZIP validés sur un serveur PC local appairé, avec origines CORS explicites et tailles bornées.
- [x] Vérifier les PNG, dédoublonner par SHA-256, exclure les conflits et séparer les séances liées entre entraînement, validation et test.
- [x] Installer Python, PyTorch CPU, torchvision, ONNX Runtime, ONNX, Pillow et NumPy dans `.local/` ; préparer explicitement l'extracteur visuel local.
- [x] Implémenter l'entraînement d'une tête de familles et l'export ONNX : 12 tests Python réussis, dont entraînement et inférence ONNX réels sur corpus artificiel temporaire, sans candidat conservé en production.
- [x] Refuser l'apprentissage sans validation humaine, sans séances disjointes ou sans exemples suffisants par famille ; protéger l'adoption contre une précision inférieure et un changement d'évaluation.
- [x] Vérifier l'OCR local installé sur les marquages artificiels de `tests/photos` : Hager, 16 A et 30 mA reconnus par le vrai moteur Tesseract local.
- [x] Relier l'analyse de vignette, l'envoi de séance et le suivi d'entraînement à l'interface ; vérifier dans Chrome les propositions sans validation automatique, les saisies préservées et les résultats périmés. Le suivi des travaux est testé avec moteur simulé ; l'export et l'inférence CPU sont testés séparément avec Python réel.
- [x] Publier `app/` sur GitHub Pages dans `Michto-p/scanTab` et vérifier l'adresse publique : HTTP 200, déploiement Actions réussi, modules et service worker chargés depuis `/scanTab/`, puis rechargement complet hors ligne dans Chrome. Connexion réelle de cette page HTTPS au serveur PC HTTP local vérifiée dans Chrome de bureau avec permission réseau accordée.
- [ ] Essayer le téléphone réel sur le même Wi-Fi : autorisation réseau Chrome, pare-feu et HTTPS reconnu pour Safari.
- [ ] Collecter plusieurs séances réelles validées, entraîner puis mesurer la reconnaissance sur des séances réservées. Aucun modèle électrique n'est encore adopté.
- [ ] Fournir une publication et une inférence du réseau de familles sur téléphone. L'OCR et les règles de familles sans réseau d'apprentissage sont traités par la priorité d'autonomie ci-dessous.

Le modèle d'extraction ImageNet installé n'est pas un modèle de familles d'appareils électriques. Les anciennes mentions « sans dépendance » et « sans OCR » ci-dessus décrivent la livraison initiale ; l'extension ajoute des dépendances uniquement sur le PC. Aucun appel à une API d'IA distante.

Validation de l'extension : 21 tests Node réussis ; 12 tests Python réussis, export ONNX réel inclus ; recette Chrome complète avec OCR local réel et rechargement hors ligne, sans contact PC implicite. La connexion d'un téléphone réel depuis GitHub Pages reste à vérifier.

Publication : https://michto-p.github.io/scanTab/ ; dépôt https://github.com/Michto-p/scanTab. Serveur installé et démarré sur ce poste, port 8787. `Demarrer-PC.cmd` permet de le lancer ou de réafficher l'adresse et le code s'il est déjà actif. Les données, modèles PC et codes sont exclus de Git.

Essai du serveur installé avec le vrai sous-processus Python : création d'un travail, suivi authentifié, rejet du corpus vide et conservation de zéro image, zéro lot et aucun modèle électrique. Les tests ne constituent donc pas un apprentissage de production. À valider maintenant : collecte depuis un téléphone réel ; aucune phase suivante n'est engagée.

## Priorité active – analyse autonome sur téléphone

Correction explicite de l'utilisateur : fournir le travail de base embarqué avant la collecte de données, le PC étant facultatif.

- [x] Embarquer Tesseract.js 7.0.0 et ses langues localement (17,14 Mo, SHA-256 et licences), avec cache complet : OCR réel vérifié après coupure réseau/cache HTTP et fermeture effective des serveurs web et PC.
- [x] Extraire les marquages et proposer les familles par règles prudentes de provenance `regles_ocr`, sans attendre un modèle entraîné. Différentiels ambigus, contradictions et faible confiance restent inconnus ; pas de validation automatique.
- [x] Estimer les rangées, les séparations réelles et le pas modulaire : 12 tests géométriques réussis sur les scénarios annotés, dont 8/13 modules, appareils larges, demi-modules, fond sombre, reflets, perspective rejetée et repère explicite de 18 mm. Intégration de la suppression du défaut 13 modules avec le parcours ci-dessous.
- [x] Fournir l'analyse automatique de la photo, de la rangée ou d'une vignette sur téléphone, avec progrès, annulation effective, sauvegarde des lectures terminées et préservation des saisies humaines. La relecture peut améliorer une suggestion automatique moins confiante. Calibration tactile de 18 mm, reprise après annulation et absence de validation automatique vérifiées dans Chrome.
- [x] Tester sur les références annotées et publier la mise à jour GitHub Pages : déploiement réussi, page publique HTTP 200 ; OCR réel et parcours automatique, annulation/reprise et calibration tactile réussis après rechargement hors ligne depuis `/scanTab/`, sans PC configuré.
- [ ] Recette réelle Android/iOS et photos de tableaux : segmentation, reflets, lisibilité, performances. Ne pas confondre les essais synthétiques avec une qualité attestée sur le terrain.

Vérification de l'autonomie : 45 tests Node réussis. Recette Chrome : 6 contrôles initiaux, parcours manuel et liaison PC conservés ; puis serveurs web et PC de recette réellement fermés, réseau/cache HTTP désactivés, rechargement complet et 5 contrôles OCR embarqué + 5 contrôles de parcours automatique réussis. Le dessin annoté de 8 modules donne 6 PNG pleine résolution `[2,1,1,1,1,2]`, les marquages attendus et les propositions différentiel/disjoncteurs/contacteur, sans validation. Temps observé environ 1,3 à 2 s sur ce PC, aucune mesure de téléphone réel ni de précision métier. `/shared` inchangé.

Recette publique finale : les mêmes 10 contrôles OCR/parcours ont réussi avec la PWA de GitHub Pages hors ligne et aucun PC configuré. Sur ce PC : premier OCR ~0,45 s ; action complète sur le dessin de 8 modules ~1,15 s. Les tâches terrain restent ouvertes ; le PC et le futur corpus ne bloquent plus le travail de base embarqué.

## Travail en cours – automatisation renforcée du 23 novembre 2026

- [x] Démarrer le parcours local dès la capture/import, avec option de mode manuel conservée.
- [x] Proposer le cadrage et le redressement par géométrie, en conservant les corrections et les incertitudes.
- [x] Effectuer géométrie/redressement/détourage dans un Web Worker local, avec annulation de toutes les étapes.
- [x] Ajouter un détourage transparent prudent, un aperçu comparatif et un téléchargement PNG, sans altérer la vignette originale d'apprentissage.
- [x] Vérifier le parcours complet hors ligne, les annulations, les originaux et les exports puis publier la mise à jour.

Vérification locale : 63 tests Node réussis, dont 7 scénarios de cadrage, 8 de détourage et 3 de redressement des pixels. La recette Chrome réussit ses 22 contrôles détaillés et ses parcours complémentaires : mode manuel, import automatique, arrêt dès la recherche de cadrage puis pendant l'OCR, reprise, calibration tactile, saisies conservées, original intact, vrai PNG transparent téléchargé, IndexedDB et ZIP conservés. Les serveurs web et PC sont effectivement fermés et le cache HTTP coupé avant la recette embarquée. Aucun débordement à 390 px. Le cache v8 inclut tous les modules des workers. Aucun changement dans `/shared` ni ajout de dépendance.

Ces essais restent synthétiques. Sur ce PC, le dessin autonome de 8 modules et 6 appareils prend environ 1,65 s ; les performances Android/iOS et la précision sur photos réelles restent à mesurer. Le détourage retire seulement un fond homogène nettement distinct, connecté au bord : les façades touchant le cadre, les fonds variables et les contours ambigus restent intacts avec une explication. L'original reste la source de l'OCR et du ZIP ; le PNG transparent est un téléchargement distinct.

Publication du 23 novembre : commit applicatif `0399041`, déploiement GitHub Pages réussi ([exécution 45148784806](https://github.com/Michto-p/scanTab/actions/runs/45148784806)), page publique HTTP 200 et cache v8 confirmé dans un profil neuf. Les 16 contrôles publics OCR/worker/parcours/PNG téléchargé passent après rechargement avec réseau et cache HTTP désactivés, depuis `/scanTab/` et sans PC configuré ; environ 1,64 s sur le dessin de 8 modules sur ce PC. Les anciens cadrages sans provenance sont conservés comme manuels au chargement. Les tâches terrain restent ouvertes ; aucune phase suivante n'est engagée.

## Priorité active – repérer les appareils avant de lire leur format

- [x] Importer plusieurs photos et les analyser successivement, avec conservation des résultats et arrêt du lot.
- [x] Repérer les façades indépendamment de l'échelle, respecter les appareils de 2,5 modules et exclure les espaces visibles lorsque leurs contours sont distincts ; limites réelles ci-dessous.
- [x] Permettre la lecture des appareils repérés même lorsque le nombre de modules reste inconnu ; confirmer la largeur avant validation et export.
- [x] Identifier une prise modulaire sur marquages/références connus, confronter la largeur à la lecture et afficher les incertitudes.
- [x] Vérifier ces parcours hors ligne sur les références annotées, publier et documenter les limites sur photos réelles.

Recette locale : **97 tests Node réussis**, puis recette Chrome complète avec serveurs web et PC réellement fermés et réseau/cache HTTP désactivés. Les 30 contrôles détaillés embarqués réussissent : OCR, workers, import automatique, annulations, lot de photos avec fichier invalide, sélection tactile d'une façade, prise isolée sans échelle, correction de référence retirant son ancien format, validation humaine de 2,5 modules et ZIP conservant les PNG originaux. Les parcours manuels et la liaison PC restent vérifiés séparément avant la coupure réseau. Les originaux de la photo précédente sont libérés en mémoire après sauvegarde pour le traitement du lot. Aucune dépendance ajoutée, `/shared` inchangé.

Une photo publique réelle est désormais gardée dans `tests/photos`, avec attribution et licence CC BY-SA 3.0 ; elle ne sert pas à l'apprentissage. La recette géométrique retrouve 20 façades par rangée centrale (couverture des bandes annotées : 98,7 % et 90 %, sans chevauchement), malgré le coffret voisin. Le parcours complet avec cadrage fournit 42 vignettes, toutes lues par Tesseract local et non validées, en environ 3,08 s sur ce PC. Les marquages de cette ancienne image sont trop petits pour certifier les références ; les bandes cibles ne sont pas un comptage métier certifié. Des appareils bas restent manqués ou mal séparés et la recherche sans cadrage propose encore des subdivisions et des zones de coffret. Les zones sans échelle sont explicitement à vérifier. Ces résultats ne prouvent pas une reconnaissance universelle ni le respect des 5 s sur téléphone.

Publication vérifiée : commit applicatif `ea75525`, [déploiement GitHub Pages réussi 45215881234](https://github.com/Michto-p/scanTab/actions/runs/45215881234), page publique HTTP 200 et cache **v10** dans un profil Chrome neuf. Après coupure du réseau et du cache HTTP, les **30 contrôles publics** OCR/worker/parcours/lots/ZIP/photo réelle réussissent depuis `/scanTab/`, sans PC configuré. Dernière mesure publique sur ce PC : dessin de 8 modules ~1,83 s ; photo réelle de 42 vignettes ~4,32 s. Ces durées varient selon la charge du poste et ne constituent pas une mesure mobile. Les 42 PNG restaurés ont aussi été comparés aux rectangles de l'image redressée : dimensions conformes et pixels RGBA identiques ; toutes les miniatures sont visibles après décodage. Le compteur de vignettes reste cohérent après correction humaine.

La phase 1 reste ouverte pour les essais sur un corpus réel varié et les téléphones Android/iOS, notamment caméra, orientation, mémoire et performances. Aucune phase suivante engagée.

## Priorité active – parcours simplifié du 24 novembre 2026

Retour utilisateur : très peu d'appareils détectés en pratique et page trop chargée. Les recettes précédentes ne suffisent pas à attester la qualité métier. Reprendre le parcours autour de la photo et d'une sélection simple.

- [x] Épurer l'écran principal et présenter photo, cadrage automatique puis sélection directe avant lecture.
- [x] Ajouter la sélection tactile d'une zone et son nombre total de modules ; utiliser ce repère pour retrouver les appareils simples et larges sans fabriquer de séparations.
- [x] Lire uniquement les découpes choisies et rapprocher l'OCR des références embarquées ou déjà validées localement.
- [x] Adapter les champs au type d'appareil et retirer les caractéristiques incompatibles après une correction humaine de famille.
- [x] Vérifier le parcours simplifié, sa persistance et le fonctionnement hors ligne, puis publier et documenter les limites restantes.

Vérification locale : **122 tests Node réussis**, dont 14 de sélection calibrée et 11 sur les types/références validées. Les **19 contrôles guidés Chrome** réussissent après rechargement réseau/cache HTTP coupés, avec vrais gestes tactiles et moteur Tesseract local : import sans OCR, zone de huit modules donnant six appareils `[2,1,1,1,1,2]`, zoom de la zone, seulement deux appareils choisis et lus, fiche disjoncteur sans champs différentiels, correction du type et réouverture. Revenir à la sélection puis ajouter une autre zone conserve identifiants, pixels et corrections des premières découpes. Une validation par l'interface de la référence Hager MFS716 est retrouvée sur une nouvelle lecture de même marque/référence, avec source `base_validee` et sans nouvelle validation. IndexedDB est parcouru une seule fois, sans renvoyer les images dans la liste des références. Anciennes recettes de capture/manipulation manuelle, liaison PC, ZIP et détourage conservées et vérifiées.

La sélection est extraite de l'image avant réduction pour préserver les détails d'une petite zone dans une grande photo ; les vignettes restent découpées dans l'image redressée pleine résolution. Pendant une lecture de lot, toutes les miniatures ne sont plus recréées à chaque appareil. Les captures 390 px montrent les réglages repliés, le rail horizontal et les seules caractéristiques pertinentes. Aucune dépendance ajoutée et `/shared` inchangé. Dernière mesure du parcours guidé de six appareils sur ce PC : environ 2,29 s ; d'autres recettes sur poste chargé ont dépassé 5 s. Aucune performance Android/iOS attestée.

Limites restantes : le repérage global garde ses faux positifs et appareils manqués ; la sélection d'une rangée et de son total modulaire sert de repère supplémentaire, pas de reconnaissance sémantique entraînée. Sur la photo publique, des joints faibles restent fusionnés, même avec une zone calibrée ; un grand intervalle peut donc contenir plusieurs appareils. Les zones sans joint restent inconnues. Aucun score de précision métier n'est déduit de ces dessins, d'une seule photo publique ou d'un nombre de contrôles réussis.

Publication finale du 24 novembre : parcours applicatif `5610a73`, workflow fiabilisé `9803c17`, [déploiement réussi 45355573233](https://github.com/Michto-p/scanTab/actions/runs/45355573233), page publique HTTP 200 et cache **v11** dans un profil Chrome neuf. Les deux premières tentatives avaient échoué à retrouver l'archive puis à distinguer deux archives de même nom ; chaque tentative utilise désormais un nom unique et attend sa disponibilité, sans dépendance nouvelle.

Les **50 contrôles publics** réussissent après coupure réseau/cache HTTP depuis `/scanTab/`, sans PC configuré : OCR, workers, parcours guidé, correction de type, base validée locale, annulations, lots, originaux et ZIP, puis photo réelle. Dernières durées sur ce PC : six appareils du guidage ~3,63 s ; 42 vignettes de la photo réelle peu lisible ~44,59 s. La segmentation seule prend ~0,21 s sur cette image, mais les lectures OCR de mauvaise qualité restent coûteuses. Le temps de lecture cible et la robustesse sur Android/iOS restent donc non validés. Ne pas présenter la réussite fonctionnelle de cette recette comme une détection exhaustive ni comme une reconnaissance métier fiable.

Le parcours demandé est publié. La phase 1 reste ouverte pour l'amélioration sur les photos réelles et la recette des téléphones ; aucune phase suivante engagée.

## Priorité active – façades complètes et redressement avant OCR

Retour après essai : le logiciel ne trouve toujours pas correctement largeur et hauteur des appareils. Le parcours et ses tests réussis ne prouvent pas la justesse des contours. Défauts identifiés : les projections peuvent prendre une bande de marquage pour la hauteur d'une façade ; le cadrage exige un grand coffret et une rangée déjà calibrable ; l'OCR reçoit encore un rectangle englobant plutôt que chaque quadrilatère redressé.

- [ ] Détecter les quatre côtés des façades dans le plan de l'image et refuser les simples bandes de marquage.
- [x] Intégrer le détecteur de contours en deux dimensions, sans imposer le coffret ni une hauteur physique d'appareil ; confronter ses propositions aux contours externes de référence.
- [x] Grouper les façades en rangées orientées sans exiger un coffret ni une échelle préalable.
- [x] Redresser chaque découpe en pleine résolution avant OCR et conserver ses coordonnées source.
- [x] Estimer les modules dans le plan redressé et intégrer cette géométrie au parcours existant ; laisser l'échelle inconnue sans indice suffisant et proposer le total confirmé ou un repère humain de 18 mm.
- [x] Retenir les mots OCR fiables malgré un score global faible, avec un seul secours agrandi et rejet des lectures contradictoires.
- [x] Confronter contours, hauteurs, largeurs, PNG et OCR à une photo réelle lisible avant publication ; consigner les échecs restants.
- [x] Vérifier l'étalonnage par deux touchers sur une rangée inclinée, les coupes observées, les unités et l'abandon d'un repère incomplet.
- [x] Publier cette correction et vérifier le parcours depuis GitHub Pages après coupure du réseau.
- [ ] Compléter le corpus réel varié et la recette sur téléphones Android/iOS ; mesurer mémoire et durée par rangée.

Précision utilisateur : photos avec cache/plastron. La cible est la façade visible, sans reconstituer les bornes cachées. Le 27 novembre, le nouveau moteur retrouve les sept façades de la photo ABB presque frontale, dont le grand appareil précédemment manqué. La variante tournée de 12° retrouve aussi sept contours après recherche dans le plan redressé et contrôle des joints. Les contours sont approximatifs : les observations, écarts aux coins, inconnus et faux positifs sont conservés dans `tests/photos/geometrie-reelle-observe.json`, avec figures et attribution. Les transformations du même JPEG ne sont pas de nouvelles photos terrain. La forte perspective tronque encore plusieurs appareils ; l'ancienne miniature domotique provoque encore des faux positifs de plastron. Le refus systématique des bandes de marquage reste donc ouvert.

La recette Chrome hors ligne sur les vrais pixels ABB vérifie sept propositions avant toute lecture, la confirmation humaine du total de dix modules donnant `[4,1,1,1,1,1,1]`, puis le toucher d'un seul disjoncteur et sa lecture `B16` depuis un PNG redressé de 184 × 486 pixels, non validé. Marque et référence restent inconnues. La largeur physique n'est pas déduite de la seule hauteur : elle reste à confirmer sur cette photo. L'étalonnage tactile utilise les vrais pixels de la variante inclinée et une rangée définie par les annotations pour isoler le repère humain ; ce contrôle n'atteste pas le détecteur. Les nouveaux quads sont également conservés dans IndexedDB. Revenir sur une même découpe conserve son identifiant, ses pixels et les corrections humaines ; changer réellement son contour impose une nouvelle lecture et validation.

OCR vérifié séparément sur des découpes réelles : ABB avec plastron `B16`, Hager simple `C16` après une lecture agrandie ; ABB marque/référence restent inconnues, plusieurs Hager également. Le Hager tripolaire ne fournit que sa marque fiable. Les TSV bruts et les inconnus sont conservés dans `tests/photos/ocr-reel-pwa-observe.json`, sans validation ni apprentissage. Protection ajoutée contre `116 A` fabriqué par une référence fragmentée et `2P` issu du schéma. Les mots gardent le seuil de 80 %, les contradictions ne sont pas départagées par leur score ; 18 tests OCR ciblés réussis. Ces trois découpes ne constituent pas une mesure de précision générale.

Correction de netteté : un bruit inférieur à un quart de pixel sur une façade droite ne déclenche plus une homographie inutile. Les côtés sont moyennés puis arrondis, et le quad enregistré décrit les pixels réellement extraits. Le test Chrome compare les pixels au recadrage droit ; le vrai redressement incliné reste comparé au redressement pleine résolution de référence. Sur le dessin de recette, cette correction retrouve la classe A au-dessus de 80 % sans abaisser le seuil de lecture. Une unique seconde passe agrandie reste disponible lorsqu'une classe différentielle manque malgré la famille et la sensibilité lisibles.

Recette locale du 27 novembre : 186 tests Node et les 57 contrôles embarqués passent avec serveurs web et PC fermés, réseau et cache HTTP coupés : OCR, sélection, champs propres au type, annulation/reprise, lots, PNG, base humaine locale, ZIP, photo ABB et calibration inclinée. Le moteur 1D historique reste testé séparément pour les corrections avancées ; ses anciens nombres de rectangles ne mesurent pas la qualité du nouveau détecteur. Les parcours manuels, la liaison PC explicite et la restauration IndexedDB passent aussi. Aucun ajout de dépendance ni modification de `/shared`. La phase 1 reste ouverte.

Piste suivante, non intégrée : en perspective, `persistentSides` écarte deux joints pourtant soutenus à plus de 98 % parce qu'il exige quatre joints supplémentaires ; sa direction initiale perpendiculaire aux horizontales manque aussi des joints convergents avant les essais de pente. Une variante privée fondée sur les segments verticaux observés améliore certains contours mais fusionne deux appareils : elle n'est pas assez concluante pour remplacer le code testé. Reprendre ce cas avec les mêmes annotations et les refus sur scènes synthétiques, sans ajuster les attendus au détecteur.

Publication du 27 novembre : commit applicatif `f3cf44d`, [déploiement GitHub Pages réussi 45971016306](https://github.com/Michto-p/scanTab/actions/runs/45971016306), page publique HTTP 200 et cache **v12** dans un profil Chrome neuf. Les 57 contrôles embarqués passent également depuis `/scanTab/` après rechargement avec réseau et cache HTTP coupés, sans PC configuré. Le contrôle public comprend la vraie photo ABB, le seul PNG B16 choisi, les largeurs après total humain confirmé et l'étalonnage incliné. La version est affichée en bas de page ; fermer puis rouvrir les anciennes instances permet d'activer la mise à jour. Cela ne valide toujours ni toutes les photos en perspective ni les performances sur Android/iOS. Aucune phase suivante engagée.

## Mesure sur corpus réel privé – 2 décembre 2026

L'utilisateur a fourni 7 photos réelles (6 tableaux, Legrand DNX³ et Schneider Resi9, dont un avec plastron). Elles sont rangées par séance dans `tests/photos/corpus-cfa/`, **exclu de Git** (installations privées). `annotations.json` décrit 142 façades rangée par rangée ; ces annotations sont des propositions de Claude **à faire valider par l'utilisateur** et ne servent pas à l'apprentissage.

`node tests/mesure-corpus-cfa.mjs` reproduit les deux parcours de l'application (le script s'arrête sans erreur si le corpus est absent) :

- Automatique (photo réduite à 1100 px, `analyzeFacades`, confiance >= 0,75) : **14/142 façades trouvées** (IoU >= 0,5), 6 précises (IoU >= 0,75), 17 fusions, 25 propositions hors appareil. À 2000 px : 13/142, donc la résolution n'est pas la cause.
- Guidé (rangée encadrée avec 15 % de marge, total de modules saisi, `analyzeSelectedRow`) : **27/142**, 4 précises. Aucune proposition sur les 5 rangées Schneider sans plastron : la façade bicolore est prise pour « plusieurs rangées ». Ailleurs, les joints sont écartés comme « incompatibles avec l'échelle » et les appareils fusionnent.

Défauts observés : le détecteur automatique ne sépare pas les rangées avant de chercher les joints. Il propose de hautes bandes traversant plusieurs rangées, voire tout le plastron. Ces chiffres constituent la référence avant toute correction.

- [ ] Faire valider les annotations du corpus par l'utilisateur.
- [x] Choisir la stratégie de correction : l'utilisateur a accepté le 2 décembre les pistes A (détection en deux temps), B (mode guidé assoupli) et C (détecteur appris, plus tard).

### A et B – détection par le pas répété (2 décembre 2026)

Nouveau module `app/segmentation/periodique.js`, sans dépendance :
- **A, automatique.** Bandes horizontales claires dont les traits verticaux se répètent à un pas régulier (autocorrélation), regroupées en rangées. Une rangée doit mesurer au moins 1,8 pas de haut après rognage, et une rangée forte écarte les bandes voisines (bornes à vis au demi-pas). Les coupes sont choisies par programmation dynamique sur des joints visibles et persistants, avec des largeurs de 1 à 4 modules par demi-module et un contenu clair et texturé. La hauteur est ensuite ajustée sur la luminosité médiane de la façade. `analyzeFacades` l'essaie en premier ; le détecteur de contours reste en secours.
- **B, guidé.** `segmentGuidedRow` cherche les joints au pas déduit du total confirmé. Sans chaîne suffisante, les coupes sont placées au pas régulier puis recalées sur le trait visible le plus proche, avec un avertissement ; c'est l'assouplissement de la consigne du 24 novembre accepté par l'utilisateur. Une zone uniforme ou sans joint reste indécidable.

Mesure sur le corpus privé (142 façades) :

| Parcours | Avant (v12) | Après |
|---|---|---|
| Automatique, utilisables pour la lecture | 15 | **92** |
| Automatique, IoU >= 0,5 | 14 | 76 |
| Automatique, hors appareil | 25 | 15 |
| Guidé, utilisables | 28 | **123** |
| Guidé, IoU >= 0,5 | 27 | 124 |

« Utilisable » : la découpe recouvre horizontalement la façade (IoU >= 0,6), contient au moins 80 % de sa hauteur et ne dépasse pas 2,5 fois cette hauteur (les bornes peuvent être incluses). Limites restantes : petite rangée derrière plastron (TD1, 4 appareils) et rangées basses partiellement manquées. Il reste aussi une bande parasite sur un mur, un appareil fantôme ajouté en bout de rangée sur le rail DIN, et la photo prise de loin (pas d'environ 23 px) mal comprise. Pas de correction de perspective dans ce module : une forte inclinaison n'est pas gérée. Les annotations restent à valider par l'utilisateur ; aucune mesure sur téléphone.

- [ ] C – Détecteur appris : nécessite plusieurs dizaines de tableaux annotés et validés, ainsi qu'une décision sur l'export des contours. Le format ZIP d'apprentissage ne contient aujourd'hui ni la photo source ni les coordonnées, et il ne doit pas être modifié sans accord. Entraînement possible sur PC avec torchvision (autorisé), inférence téléphone avec ONNX Runtime Web (prévu par AGENTS.md).

Vérification : 189 tests Node réussis, dont 3 nouveaux sur `periodique.js`. Recette Chrome principale réussie. Recette `--mobile-ocr` : toutes les recettes fonctionnelles réussissent (OCR embarqué, détourage, guidée, autonome, collecte, photo ABB réelle avec lecture B16, calibration inclinée). L'étape finale de réouverture d'une collecte dépasse son délai, **avec ou sans ce changement** (vérifié sur le code précédent via `--calibration`) : défaut préexistant du script de recette, à corriger. Cache **v13**. Aucune dépendance ajoutée ; `/shared` inchangé.

- [ ] Corriger l'étape de réouverture de collecte de `tests/run-browser.mjs` après les recettes mobiles (dépassement de délai préexistant).

Publication du 2 décembre : commit `50c23b7` poussé sur `Michto-p/scanTab` ; la page publique sert le cache **v13** et `segmentation/periodique.js` (HTTP 200). La recette complète hors ligne depuis `/scanTab/` et l'essai sur un téléphone réel restent à faire.

## Retour terrain du 3 décembre 2026 et banc pédagogique

Retour utilisateur : différentiels souvent manqués, disjoncteurs regroupés par trois. Parcours attendu : redresser la rangée selon l'angle, détecter les rangées en multiples de module, puis ajuster d'un demi-module ou d'un module si la largeur ne tombe pas juste. L'utilisateur a fourni 9 photos d'un banc pédagogique (longues rangées de disjoncteurs, télérupteurs, contacteurs HC, différentiels ; 132 appareils annotés, séance unique `banc-cfa`, dossier privé exclu de Git). Le corpus compte maintenant 16 photos et 262 façades annotées, toujours à valider par l'utilisateur.

Corrections dans `periodique.js` :
- Largeur arrondie au demi-module le plus proche (tolérance absolue), avec un coût a priori pour 1,5, 3 et 4 modules ; une largeur de 2 modules ou plus est refusée si un joint franc la traverse (fin des groupes de trois). Pas affiné sur les appareils d'un module, puis nouvelle passe.
- Rejet des rangées sans élément nettement sombre (mur crépi, fond uni), appliqué avant le tri des rangées concurrentes.
- Recours « pile » : deux rangées de bornes à vis au même pas, ou au demi-pas, encadrant une zone claire de 1,6 à 4,5 pas, désignent une façade. Les piles ne passent qu'après les rangées ordinaires : en premier choix, elles dégradaient les tableaux (153 utilisables, 54 hors appareil).
- Mode guidé : la zone tracée est prise sur toute sa hauteur, seulement rognée des lignes peu claires. Avant, il retenait souvent la bande des bornes, plus régulière.
- Essai abandonné : périodicité sur des demi-largeurs pour les rangées courtes (plus de faux positifs, TD1 perdu).

Mesure sur 262 façades (16 photos) :

| Parcours | Avant ce jour | Après |
|---|---|---|
| Automatique, utilisables | 148 | **180** |
| Automatique, hors appareil | 31 | 33 |
| Guidé, utilisables | 148 | **222** |

Le script de mesure ignore désormais les zones déclarées « à ignorer » (rangées partielles, appareils coupés par le bord) et calcule le pas d'une rangée annotée sur ses appareils les plus étroits.

Reste à faire : redressement de l'angle avant la recherche des rangées (non encore implémenté), rangée des différentiels du banc (0/9 en automatique), photo prise de loin, faux positifs sur la photo Schneider XE en perspective.

- [ ] Redresser la photo (angle) avant de chercher les rangées, puis mesurer.
- [ ] Faire valider par l'utilisateur les 262 annotations (familles et contours).
- [ ] Décider du découpage par séance pour un premier modèle : télérupteurs et contacteurs n'existent que dans la séance `banc-cfa`.

Corrections avant publication (3 décembre) : la recette mobile a révélé une découpe automatique trop serrée, avec laquelle l'OCR ne lisait plus le B16 de la vraie photo ABB. Une marge d'au plus 5 % est ajoutée en haut et en bas, mais seulement sur des lignes texturées (suite de la façade), jamais sur un fond uni : ABB passe à y 58–534 pour un contour annoté à 60–537. En mode guidé, les bandes de fond uni comprises dans le cadre sont retirées. Mesure : 177 utilisables en automatique, 221 en guidé (262 façades). 189 tests Node réussis ; `--mobile-ocr` : 10 recettes réussies, aucun contrôle en échec, seul le dépassement de délai préexistant de la réouverture finale (ligne 186) subsiste. Cache **v14**.

Tableau de validation des 262 annotations publié comme artefact privé, avec une base `validations` (un document par appareil : statut, famille, marquage, contour, proposition d'origine) à relire pour mettre à jour `annotations.json`.
