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


## Résultat final publié

**GO pour cette publication CRO silencieuse.** Version active 5ecd6bd9-0c73-401f-876d-f5e3712ca5bf ; application 0626f783cf3e74800c89294ecd8dfe312b03ac9e. Le CRM demeure 5dc7dfe9-54ed-445e-a4c1-c2a51f18ff9d. Retour arrière AzarBio seul vers 4e62bb4d-2ae3-4790-b0fb-04c403bf5608, sans rollback CRM.

- **40/40 tests** et compilation passent ; contrôles du JavaScript réellement généré et du périmètre de modification passent.
- **24 redirections HTTP, 12 contrôles HTTPS, 14 contrôles médias** passent sur les deux domaines : empreintes exactes, vrais 206 début/fin de fichier, 416, HEAD et absence publique de l'AAC (404). Cloudflare peut omettre Content-Length sur les flux ; les octets et Content-Range sont contrôlés directement.
- Catalogues, prix, révisions 3/12, six routes avec leurs identifiants, version/paramètres/bindings/tâches du CRM et empreintes des assets Vitamor inchangés. /details préservé. Aucune commande réelle créée.
- Navigateur publié : image réelle chargée, vidéo décodée 15 s sans erreur (readyState 4), lecture silencieuse et pause hors écran ; mobile/desktop et coordonnées publiées contrôlés, aucune erreur console capturée. Captures dans la conversation.

Les limites ci-dessus restent ouvertes : écoute/validation ASMR, preuves et accords clients, composition, iPhone/Safari et Chrome physiques, Lighthouse/CWV terrain, vraie commande/challenge en production, réception des plateformes et évolution réelle du taux de conversion. La publication n'est pas une validation générale des campagnes publicitaires.

## Restauration commerciale autorisée — préparée localement, NON DÉPLOYÉE
- Le propriétaire a confirmé que les témoignages/photos/textes et la liste de fruits étaient déjà approuvés. Leur retrait CRO est annulé localement. Les quatre témoignages (balisage, photos et citations) et la section des six fruits sont restaurés à l’identique depuis a94813d ; FAQ de composition rétablie.
- La règle permanente est inscrite une seule fois dans AGENTS.md du projet et dans le fichier global actif, avec un périmètre exclusivement AzarBio. L’ancienne consigne contradictoire de retrait est remplacée. Ne pas supprimer/masquer/modifier ces contenus sans accord explicite ; signaler les doutes.
- Production inchangée : azarbio-pages 5ecd6bd9-0c73-401f-876d-f5e3712ca5bf. Aucun déploiement, push, fusion, changement CRM/Vitamor, prix, stock, commande ou tracking. La publication de cette restauration attend l’accord explicite du propriétaire.

- Validation locale de la restauration : 40/40 tests, compilation à blanc, sections du HTML compilé strictement identiques à a94813d et quatre photos identiques octet pour octet. Mobile 390 / desktop 1366 contrôlés : photos décodées, six fruits visibles, pas de débordement horizontal ni d’erreur console capturée. Checkout, tracking, Turnstile, contacts, vidéo/Range, configuration Worker et proxy /details inchangés en source. Règle présente une seule fois dans chaque AGENTS.md actif (global et projet). Aucun déploiement ni envoi de commande réelle.
