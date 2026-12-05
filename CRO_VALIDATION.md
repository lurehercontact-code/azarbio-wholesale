# AzarBio CRO phase 2 — résultat publié et vérifié

Mise à jour frontend du 2026-12-05 : logo officiel publié avec accord explicite du propriétaire, version **55c884f1-bfdc-4d8f-bcc2-50ac604c7cc4**, application **22e3523**. Largeurs 185–190px mobile / 250px desktop, badge à gauche ; CRO phase 2 préservé. Tests 45/45 et contrôles publics réussis ; Vitamor/CRM inchangés. Rollback frontend seul vers **0844ce8f-701b-459a-b14b-eb883658e2dc**. Voir PROJECT_STATUS.md pour l'état actif ; les versions ci-dessous décrivent la publication phase 2 antérieure.

**Statut : PUBLIÉ avec accord explicite du propriétaire.** Version 0844ce8f-701b-459a-b14b-eb883658e2dc, activée à 100% le 2026-12-04 à 22:58 UTC ; contrôle final le 2026-12-05. Son et rendu approuvés avant publication. Aucun déploiement Vitamor/CRM ni fusion sur main.

- Mission : [issue #9](https://github.com/lurehercontact-code/azarbio-wholesale/issues/9).
- Branche locale : codex/cro-phase2-20261204. Code applicatif : **cbf1cf6ba0eb592d346bebb7f0db0ec1186d1d5c**.
- Instructions distantes de721b1 intégrées par rebase en conservant la restauration locale (0ad9805). Les instructions permanentes du propriétaire restent dans AGENTS.md du projet et dans le fichier global actif.
- Production phase 2 : azarbio-pages **0844ce8f-701b-459a-b14b-eb883658e2dc** ; CRM inchangé **5dc7dfe9-54ed-445e-a4c1-c2a51f18ff9d**. Retour arrière AzarBio seul : **5ecd6bd9-0c73-401f-876d-f5e3712ca5bf**.
- Aperçu interactif local : http://127.0.0.1:4321/?preview=phase2 (commandes fictives et SDK publicitaires neutralisés).
- Captures/galerie : dossier local phase2-evidence/captures et phase2-evidence/REVIEW.html, hors dépôt public. Cinq pages complètes : 320, 390, 430, 768 et 1366 px ; Hero mobile/desktop, vidéo pause/lecture et son activé/coupé. Les captures montrent les polices chargées ; la dernière correction de chargement est contrôlée séparément sans changer le rendu chargé.

## Changements par rapport à la référence publiée

| Zone / fichier | Réalisation | Vérification |
| --- | --- | --- |
| Hero — src/page.js | Kicker et H1 en deux niveaux demandés, prix d'entrée/poids/sachets issus de l'offre disponible la moins chère ; CTA vers offres et calculateur. Suppression du bloc qui répétait prix/quantité. | Catalogue fictif modifié/indisponible testé ; prix commerciaux réels jamais modifiés. Produit, prix et CTA dans le premier écran mobile. |
| Identité — src/cro-styles.js, polices locales | Palette conservée, Tajawal 400/500/700 WOFF2 locale, titres centrés, textes lisibles, boutons ≥44 px, cartes harmonisées, formulaire sans effet 3D lourd, grille calculateur équilibrée. | Six WOFF2 (57 048 octets) et [licence SIL OFL](https://raw.githubusercontent.com/google/fonts/main/ofl/tajawal/OFL.txt) conservée. Aucun appel Google Fonts au chargement. |
| Vidéo — src/video.js | Titre/sous-titre centrés au-dessus sur mobile/desktop, lecteur 512×910 à largeur 280–320 px sans recadrage ; contrôles en superposition, aucun bloc vide sous le lecteur. Play/Pause central, volume avec libellé/aria-pressed, durée et erreurs seulement si nécessaires. | Lecture réelle readyState=4, durée 15 s ; pause, unmute/mute, opacité du bouton pendant lecture, centrage et pause hors écran contrôlés. Mouvement réduit, data saver, refus autoplay et annulation normale testés. |
| Son naturel — média approuvé | Extraction stéréo du bruit original, filtrage/atténuation de bruit et limitation ; aucune musique, voix off ou bruit fabriqué. Original conservé privé ; flux H.264 copié sans réencodage. | Source SHA original vérifié ; propriétaire a écouté et approuvé le MP4 nettoyé. Décodage complet H.264/AAC/450 images ; moov avant mdat. RMS 0.0978, pic 0.7088, aucun échantillon PCM écrêté ; décalage d'enveloppe estimé 30 ms. L'assistant ne revendique pas une écoute physique au casque. |
| Média — src/media.js, src/index.js | Nouvelle route exacte /gros/assets/azarbio-15s-natural.mp4, taille/SHA mis à jour ensemble ; ancien fichier silencieux et sa route conservés pour les pages déjà ouvertes. | Vrais octets du média dans le Worker compilé, sur les deux noms d'hôte : plages ouvertes/suffixes, 206, 416, HEAD et If-Range. Vérifications réseau publiques sur les deux domaines réussies : empreintes exactes, 206, 416, HEAD et If-Range ; original privé 404. |
| Témoignages / composition — src/page.js | Quatre photos et citations originales a94813d rétablies avant formulaire. Composition/FAQ originales conservées. Défilement manuel au clavier, sans carrousel automatique. | Textes exacts et empreintes des quatre photos identiques ; six fruits présents ; photos décodées dans l'aperçu. Aucun témoignage inventé, aucun contenu commercial approuvé retiré. |
| Offres / calculateur | Trois offres, meilleur prix/kg calculé et coût/50g ; CTA synchronisés. Revente et emballage modifiables, hypothèses raccourcies mais conservées. | 5 kg : 100 unités théoriques, CA 1 500 DH, coût 829 DH, marge brute estimée 671 DH. Valeurs vides, négatives et décimales testées ; aucune promesse de bénéfice. |
| Parcours / footer | Hero → vidéo → offres → calculateur/usages → composition/photo → témoignages → formulaire court → FAQ/footer. Téléphone publié CRM et six rubriques AR/FR conservés. | Cinq largeurs contrôlées, aucun débordement des contrôles visibles ni collision avec WhatsApp/sticky. Six dialogues testés en arabe/français ; aucune erreur console capturée. |

## Tests et limites des preuves

**45/45 tests passent**, plus compilation Wrangler à blanc et vérification de tous les scripts du HTML compilé (aucun helper Worker dans le navigateur). Les tests de référence ne sont pas affaiblis : assertions de Hero mises à jour pour le texte demandé ; assertions ajoutées sur contenu original, contrôles overlay, fontes locales, audio sur geste, remise en muet automatique, annulation normale et ancienne route silencieuse.

- CRM natif et SQLite mémoire : reçus persistés pour 2500G/5KG/10KG, montants/poids/marque/source, attribution UTM et idempotence. Aucune base ni commande réelle utilisée.
- Navigateur isolé : sélection 5 kg par calculateur → formulaire 749 DH ; expiration Turnstile sans Lead puis nouvelle tentative : un Lead logique 749 après reçu simulé. Transport publicitaire bloqué ; ces résultats ne prouvent pas une commande en production ni la réception par Meta/GA.
- src/tracking.js, challenge.js, events.js, contact.js, footer.js, legacy-proxy.js, page-meta.js et wrangler.jsonc inchangés. Script navigateur du checkout strictement identique ; index.js ne change que l'import/dispatch média exact.
- Le diagnostic automatique de parole reste incertain. Le propriétaire a été informé et a approuvé le résultat à l'écoute. Aucune affirmation de suppression de voix prouvée par l'outil seul.
- iPhone/Safari et Chrome sur appareils physiques : **NON VÉRIFIÉS**. Autoplay/lecture/mute testés dans Chromium de l'aperçu ; pas de revendication de test iOS.
- Réception Meta/GA4/Clarity, commandes humaines/challenges réels et CAPI livré : **NON VÉRIFIÉS / hors phase 2**. Aucun faux Lead/Purchase envoyé à une plateforme, aucun événement conversion vidéo ajouté.

## Performance comparée

Trois passages alternés par version dans le même IAB visible, mêmes dimensions/catalogue/serveur et SDK tiers neutralisés. Le mode visible est nécessaire pour une mesure LCP exploitable ; les passages initiaux en arrière-plan ne servent pas de référence. Aucun gain terrain ou de conversion n'est déduit de ces observations.

| Mesure locale | Référence publiée | Phase 2 finale |
| --- | --- | --- |
| Mobile 390 px — LCP médian | 2 048 ms (1 188–2 984) | 1 576 ms (1 140–1 720) |
| Mobile — CLS | 0 | 0,000311 |
| Desktop 1366 px — LCP médian | 196 ms (148–1 040) | 232 ms (196–256), soit +36 ms |
| Desktop — CLS | 0 | 0,000077 |
| HTML gzip, même catalogue | 24987 octets | 28465 octets |

Le premier candidat avec font-display:swap produisait un CLS de 0,234. Corrigé par préchargement des graisses arabes critiques et font-display:optional. La font fallback reste cohérente si la police tarde ; aucune substitution tardive imposée. Le média final pèse 2 909 758 octets avec audio, reste lazy/preload none et joue automatiquement en muet uniquement à visibilité admissible. LCP/INP/CLS terrain, CrUX et Lighthouse : **NON VÉRIFIÉS**.

## Isolation / publication

Relevés en lecture seule : mêmes versions actives avant/après, six routes avec leurs identifiants inchangées, catalogues AzarBio révision 3 et Vitamor révision 12/configs/offres identiques hors disponibilité vivante. Réglages/bindings/tâches du CRM inchangés. Empreintes store.js/store.css Vitamor identiques à la dernière preuve vérifiée du même Worker. Aucun changement Vitamor, CRM, /details, prix, stock, commandes, clients, DNS, secrets, permissions, campagnes ou budget. Pas de push ni fusion.

**GO pour la publication CRO : accord reçu, publication effectuée et vérifiée.** Seul azarbio-pages a été activé, version 0844ce8f-701b-459a-b14b-eb883658e2dc. CRM inchangé ; URLs média, 206/416/HEAD/If-Range, contacts et catalogues vérifiés sur les deux domaines. Retour arrière frontend uniquement vers **5ecd6bd9-0c73-401f-876d-f5e3712ca5bf**, sauvegarde locale conservée ; jamais de rollback CRM pour cette mission.

Preuves locales hors Git : phase2-evidence/{ISSUE_9.md,production-before.json,production-after-readonly.json,candidate-result.json,audio-approval.json,audio-analysis.json,responsive.json,performance-visible-mobile.json,performance-visible-desktop.json,REVIEW.html,captures/}. L'original audio, modèles et transcriptions restent privés ; seul l'extrait expressément approuvé appartient au candidat public.


---

# Historique de la phase 1 (publication antérieure)

# AzarBio — validation CRO B2B, 4 décembre 2026

**Publié et vérifié** sur azarbio.store et www.azarbio.store. Worker azarbio-pages : **5ecd6bd9-0c73-401f-876d-f5e3712ca5bf**, trafic 100 %. Code applicatif : **0626f783cf3e74800c89294ecd8dfe312b03ac9e**. Référence initiale : a94813d, branche isolée codex/cro-b2b-20261204. Mission : CODEX_TASK.md / issue #8.

## Réalisation et preuves

| Fichiers | Vérification | Résultat |
| --- | --- | --- |
| src/page.js | Catalogue publié, prix modifiés/indisponibilité en fixture | Hero et quantités adaptés ; aucun prix commercial fixe ajouté. Trois coûts produit/50g : 8,98 / 7,49 / 7,00 DH. |
| src/page.js | Calculateur rendu, offre 5 kg, vente 15 et emballage 0,80 | 100 unités théoriques ; CA 1 500, coût 829, marge brute estimée 671 DH. Décimales, perte, saisie vide/négative et CTA vers la bonne offre vérifiés. |
| src/video.js, assets MP4/WebP | Décodage complet FFmpeg, lecteur navigateur réel, visibilité et commandes | 15 s, H.264 512×910, 450 images, fast-start ; lecture silencieuse/manuelle et pause hors écran fonctionnent. VM : économie de données, mouvement réduit, refus autoplay. Aucun événement marketing vidéo. |
| src/page.js | Relecture du contenu et des preuves disponibles | Témoignages/portraits retirés de l'affichage, faute de preuve d'accord et d'authenticité ; composition exacte non affirmée. Pas de condition commerciale, promesse de rentabilité ou mention de livraison ajoutée. |
| src/footer.js, src/contact.js | Six dialogues, deux langues ; destinations en fixture et test de publication CRM isolée | Fonctionnels ; coordonnées exclusivement issues du téléphone AzarBio publié. Fichiers inchangés. |
| Checkout/Turnstile/tracking | 40 tests ; CRM natif avec SQLite mémoire, trois reçus et reprises ; tests navigateur isolés | Tous passent. Expiration sans Lead, récupération 5 kg : un Lead 749 ; réponse perdue 10 kg puis reprise : un Lead 1 399. Reçus navigateur simulés, transport publicitaire bloqué. Aucun achat/Lead réel envoyé. |
| Mobile/desktop | Viewports 320×740, 390×844, 1366×900 | Aucun débordement observé ; Hero/produit/prix/CTA au premier écran mobile ; WhatsApp au-dessus de la barre fixe. Captures mobile et desktop visibles dans la conversation. |
| Sources sensibles | Comparaison à a94813d, hors fins de ligne | tracking, challenge, events, contact, footer, legacy-proxy, page-meta et wrangler inchangés ; index.js ne diffère que par un import et le routage du seul MP4, hors logique checkout/sécurité. /details et le CRM partagé ne sont pas modifiés. |

## Audio et contenu restant à valider

L'écoute au casque de l'AAC original n'a pas pu être effectuée : **NON VÉRIFIÉ**. Conformément au repli autorisé dans le brief, la copie publique est dépourvue de piste audio ; aucun bouton d'activation ni promesse de son ne s'affiche. Le MP4 original fourni est conservé intact dans .media-review, ignoré par Git et hors public. Sa publication exige une piste naturelle propre et validée. Aucun bruit de fruit n'a été fabriqué.

Les témoignages et la composition détaillée pourront revenir après validation documentée. Les informations d'emballage inclus et de conservation renvoient aux précisions de l'équipe et à l'étiquette ; aucune garantie ni durée n'est inventée.

## Performance et mesure CRO

HTML gzip du même catalogue : **24 274 → 24 987 octets** (+713). Le Hero conserve son image ; le premier viewport final demande le poster de 36 448 octets et ne charge pas le MP4 dans les dimensions testées. Le prochain visuel demandé avant était de 79 173 octets. Le MP4 pèse 2 596 998 octets et n'est attaché que pour une lecture visible admissible ou manuelle.

CLS local observé : **0**. LCP mobile local très variable avant (108 à 3 016 ms), final (1 208 à 1 268 ms) ; desktop observé avant 1 816 ms et final 1 340 ms. Ces passages IAB non contrôlés, sans réseau/CPU mobile simulé et avec SDK tiers neutralisés, **ne démontrent ni amélioration ni absence de régression des CWV réels**. Lighthouse, INP terrain et appareils réels Safari/Chrome : **NON VÉRIFIÉS**. Aucun résultat Safari n'est déduit du simple viewport.

Événements existants conservés : offer_selected, begin_checkout et Lead/generate_lead après reçu CRM uniquement. Aucun événement vidéo ajouté. Taux de clic offre, passage au formulaire et commandes persistées devront être comparés sur trafic réel à attribution comparable ; **aucun gain de conversion n'est encore mesuré**. Réception Meta/GA4/Clarity, CAPI sur commandes livrées, conformité du consentement et succès d'un challenge humain en production : **NON VÉRIFIÉS** ou phase différée, comme avant cette mission.

## Publication et retour arrière

La version silencieuse dispose des contrôles locaux nécessaires ; pas de blocage technique constaté. Cela ne constitue pas une validation globale des campagnes publicitaires. Publier uniquement azarbio-pages par version upload puis déploiement gardé ; ne modifier aucun Worker CRM/Vitamor. Retour arrière frontend uniquement vers **4e62bb4d-2ae3-4790-b0fb-04c403bf5608**. Le CRM doit rester **5dc7dfe9-54ed-445e-a4c1-c2a51f18ff9d**.

Les résultats effectifs de publication sont consignés ci-dessous et dans PROJECT_STATUS.md. Les preuves techniques et sauvegardes sont locales dans cro-evidence, hors dépôt public ; aucune donnée client, clé ni SQL de production n'y est ajoutée au dépôt.


## Correction de lecture partielle MP4

Le contrôle en production de la première version CRO a détecté une réponse 200 intégrale à Range, [limitation documentée des assets Cloudflare](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/#range-requests). La version corrective ajoute src/media.js et seulement son import/routage dans index.js : flux partiels 206, longueurs exactes, plages ouvertes/suffixes, 416, validateurs If-Range et HEAD. Trois tests supplémentaires passent, soit 40/40. Aucune autre route ni logique CRM/checkout/tracking n'est modifiée. Le test sur un iPhone réel reste NON VÉRIFIÉ ; ne pas le déduire des sondes HTTP.

Le binding Assets peut omettre Content-Length en interne : la taille/SHA du fichier approuvé sont donc vérifiés par les tests et servent de repli au calcul des plages. Le quatrième test média couvre ce cas réel ; total 40/40.


## Historique — résultat phase 1 publié

**GO pour cette publication CRO silencieuse.** Version active 5ecd6bd9-0c73-401f-876d-f5e3712ca5bf ; application 0626f783cf3e74800c89294ecd8dfe312b03ac9e. Le CRM demeure 5dc7dfe9-54ed-445e-a4c1-c2a51f18ff9d. Retour arrière AzarBio seul vers 4e62bb4d-2ae3-4790-b0fb-04c403bf5608, sans rollback CRM.

- **40/40 tests** et compilation passent ; contrôles du JavaScript réellement généré et du périmètre de modification passent.
- **24 redirections HTTP, 12 contrôles HTTPS, 14 contrôles médias** passent sur les deux domaines : empreintes exactes, vrais 206 début/fin de fichier, 416, HEAD et absence publique de l'AAC (404). Cloudflare peut omettre Content-Length sur les flux ; les octets et Content-Range sont contrôlés directement.
- Catalogues, prix, révisions 3/12, six routes avec leurs identifiants, version/paramètres/bindings/tâches du CRM et empreintes des assets Vitamor inchangés. /details préservé. Aucune commande réelle créée.
- Navigateur publié : image réelle chargée, vidéo décodée 15 s sans erreur (readyState 4), lecture silencieuse et pause hors écran ; mobile/desktop et coordonnées publiées contrôlés, aucune erreur console capturée. Captures dans la conversation.

Les limites ci-dessus restent ouvertes : écoute/validation ASMR, preuves et accords clients, composition, iPhone/Safari et Chrome physiques, Lighthouse/CWV terrain, vraie commande/challenge en production, réception des plateformes et évolution réelle du taux de conversion. La publication n'est pas une validation générale des campagnes publicitaires.

## Historique — restauration préparée avant la phase 2 (désormais publiée)
- Le propriétaire a confirmé que les témoignages/photos/textes et la liste de fruits étaient déjà approuvés. Leur retrait CRO est annulé localement. Les quatre témoignages (balisage, photos et citations) et la section des six fruits sont restaurés à l’identique depuis a94813d ; FAQ de composition rétablie.
- La règle permanente est inscrite une seule fois dans AGENTS.md du projet et dans le fichier global actif, avec un périmètre exclusivement AzarBio. L’ancienne consigne contradictoire de retrait est remplacée. Ne pas supprimer/masquer/modifier ces contenus sans accord explicite ; signaler les doutes.
- Production inchangée : azarbio-pages 5ecd6bd9-0c73-401f-876d-f5e3712ca5bf. Aucun déploiement, push, fusion, changement CRM/Vitamor, prix, stock, commande ou tracking. La publication de cette restauration attend l’accord explicite du propriétaire.

- Validation locale de la restauration : 40/40 tests, compilation à blanc, sections du HTML compilé strictement identiques à a94813d et quatre photos identiques octet pour octet. Mobile 390 / desktop 1366 contrôlés : photos décodées, six fruits visibles, pas de débordement horizontal ni d’erreur console capturée. Checkout, tracking, Turnstile, contacts, vidéo/Range, configuration Worker et proxy /details inchangés en source. Règle présente une seule fois dans chaque AGENTS.md actif (global et projet). Aucun déploiement ni envoi de commande réelle.

## Résultat de publication phase 2 — état actuel

GO pour cette publication CRO autorisée : **0844ce8f-701b-459a-b14b-eb883658e2dc**, 100%. Les validations antérieures en attente sont levées pour le son, le rendu et la restauration commerciale. La section historique phase 1 ne doit pas être interprétée comme une demande de nouvelle approbation de ces contenus.

- 45/45 tests, 24 redirections HTTP, 12 vérifications HTTPS, 28 enregistrements de contrôle média/polices réussis. Le module index.js réellement publié correspond octet pour octet au bundle testé (SHA256 1d370dfaaa7305d62e5819c2afc67e4e434dc903ebe1f3dc6a777abe84705b72).
- Navigateur public mobile/desktop, lecture/pause/son, photos restaurées, contact bilingue et absence d'erreur console capturée vérifiés. Captures production-mobile-hero.jpg, production-desktop-hero.jpg et production-mobile-video.jpg dans phase2-evidence/captures.
- CRM/version/réglages/tâches, six routes/identifiants, catalogues 3/12 et fichiers Vitamor inchangés. Devis et rejets avant admission des téléphones invalides vérifiés ; aucune commande réelle ni conversion de test envoyée.
- Retour arrière frontend AzarBio uniquement : 5ecd6bd9-0c73-401f-876d-f5e3712ca5bf. Pas de rollback CRM. Les limites terrain, téléphone physique, vrai challenge/checkout de production et ingestion publicitaire restent NON VÉRIFIÉES ; CAPI livré différé.
