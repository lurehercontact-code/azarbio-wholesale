# CODEX — Mission CRO B2B AzarBio — 2026-12-04

## Handoff local prêt
- Workspace : C:\Users\pc\AzarBio-CRO-20261204
- Branche locale isolée : codex/cro-b2b-20261204
- Base vérifiée à la préparation : a94813d (origin/cloudflare-independent-20261203). Vérifier si la branche distante a avancé avant de modifier ou publier; intégrer les changements récents sans écraser les fichiers locaux.
- Issue de référence : https://github.com/lurehercontact-code/azarbio-wholesale/issues/8
- Les médias sont déjà copiés dans le dossier public/gros/assets/ du workspace, SHA256 vérifié aux deux extrémités.
  - azarbio-15s-audio.mp4 — 2 758 972 octets, H.264/AAC, 512×910, durée 15.000 s, SHA256 8f954765ed3ee2f198a5f8fd7d7f7f7f2538f4d8c271707bc407de2c7ffe6cef
  - azarbio-video-poster.webp — 36 448 octets, SHA256 ef7737240581a36e93afd3b8d1aef554d0253e64432192113011b3c6db1c3814
- Les fichiers sont volontairement non commités avant validation de l'audio; aucune publication ni modification de production n'a été effectuée pour cette mission.
- Attention : l'audio contient la piste originale, l'isolement du bruit des fruits n'a pas été vérifié. Ne jamais exposer une conversation privée ou un commentaire hors sujet. Conserver une piste naturelle uniquement après écoute; si impossible, laisser muet et signaler le blocage.
- Ne jamais fusionner ou déployer une ancienne branche Vercel ou le Worker CRM/Vitamor. Conserver les garde-fous et changements Turnstile récents. Vérifier les chemins locaux des tests CRM dans ce nouveau worktree.
- Le dossier historique AzarBio-Independent-20261202 n'a pas été modifié au niveau de son checkout; git fetch uniquement. Ne pas écraser ses fichiers non suivis.

## Brief intégral (issue #8)
## Mission approuvée : optimisation CRO de la page de gros AzarBio
Lire AGENTS.md et PROJECT_STATUS.md, vérifier la branche actuelle cloudflare-independent-20261203 et le Worker azarbio-pages. Travailler uniquement sur AzarBio. Ne modifier ni Vitamor, ni le Worker CRM partagé, ni /details, ni les prix, ni les règles de livraison. Préserver Turnstile, consentement, tracking et checkout. Ne pas inventer de témoignages ni de résultats commerciaux.

### P0 — Hero et vidéo réelle
- Kicker : « خاص بأصحاب المحلات وبائعي الأونلاين »
- H1 : « زيد منتوج مختلف لمحلك وبدا بـ449 درهم فقط! » (prix minimum issu du catalogue publié, pas en dur ; si offre indisponible adapter le texte).
- Sous-titre : « 2.5 كيلو من الفواكه المجففة بالتبريد، تقدر تقسّمها حتى لـ50 ساشي ديال 50 جرام. » Adapter à l'offre réellement disponible et préciser nombre théorique avant pertes.
- CTA principal « اكتشف عروض الجملة » vers #offers ; secondaire calcul de marge. Afficher produit, prix d'entrée, cible B2B et CTA dès le premier écran mobile.
- Vidéo approuvée : extrait réel du fichier 1203(2).mp4 de 00:05 à 00:20, format vertical 512×910, H.264/AAC, 15 s. Le fichier préparé azarbio-15s-audio.mp4 est déjà dans public/gros/assets/ de ce workspace. Poster azarbio-video-poster.webp. Placer immédiatement après Hero, avant offres, sans remplacer les preuves réelles. Titre « شوف الجودة بعينيك… وسمع القرمشة بودنيك! ».
- Autoplay muted playsinline loop uniquement lorsque visible ; pause hors écran, bouton accessible « فعّل الصوت » / « كتم الصوت », son jamais imposé, lecture manuelle si autoplay bloqué, respect prefers-reduced-motion/data saver. Poster, preload none, IntersectionObserver, dimensions/aspect-ratio réservés, pas de vidéo en background du Hero. Héberger localement via assets du Worker AzarBio, sans tiers. Vérifier l'audio au casque : conserver le vrai son de déversement uniquement si la voix et le bruit peuvent être retirés proprement ; sinon garder la lecture silencieuse et demander validation d'une piste ASMR propre. Ne pas inventer de bruit de fruit.

### P1 — Offres et marge
- Remonter les trois offres après la vidéo (2.5 kg 449 DH, 5 kg 749 DH, 10 kg 1399 DH, valeurs dynamiques CRM). Montrer prix/kg, nombre théorique de sachets de 50g et coût produit/50g : respectivement 8.98, 7.49, 6.995 DH (arrondi 7.00). Calculer depuis catalogue et poids, jamais coder les prix en dur. Ne pas mettre « le plus choisi » sans données ; 10 kg = meilleur prix/kg si les prix le confirment.
- CTA après chaque offre vers formulaire avec la bonne sélection. Conserver formulaire court (nom, téléphone, ville, offre) et protection anti-spam.
- Calculateur : sélection offre, prix de revente modifiable (défaut illustratif 15 DH), coût emballage modifiable (défaut illustratif 0.80 DH), quantité théorique, chiffre d'affaires potentiel, coût achat + emballage, marge brute estimée. Exclure autres dépenses et pertes, hypothèse 100 % vendu, ne jamais promettre de bénéfice. Exemple 5 kg, 100×50g : CA 1500 DH, coût 829 DH, marge estimée 671 DH.
- CTA calculateur « اختار هاد العرض » synchronisé avec formulaire.

### P2 — Réassurance B2B
- Structure : Hero > vidéo > offres > calculateur et exemples d'utilisation (épiceries, magasins de fruits secs, revendeurs en ligne, cafés) > preuves sociales vérifiées > formulaire > FAQ/footer, CTA mobile toujours accessible sans chevauchement WhatsApp. Éviter les doublons.
- Montrer vrais visuels de stock et produit. Vérifier composition exacte des fruits, authenticité et accord des clients avant publication de témoignages. Pas de faux avis, de demande croissante, de rareté ou de comparaison de prix non démontrées. FAQ répondre aux objections réelles : quantité, emballage (ce qui est inclus), conservation selon informations validées, possibilité de réassort, confirmation téléphonique. Aucune mention de livraison sur page de gros. Contact dynamique du CRM AzarBio ; conserver footer existant.
- Mesurer avant/après : temps de chargement, taux de clic sur offre, begin_checkout et Lead confirmé par receipt CRM. Ne pas multiplier les événements ni envoyer conversion lors du son ou clic sur vidéo ; éventuel événement vidéo GA4 distinct seulement si consentement et déduplication validés.

### Tests / livraison
- Vérifier source de référence et état de production avant toute modification. Travail isolé, preview, régression réelle CRM locale pour les trois codes 2500G, 5KG, 10KG + idempotence, Turnstile, consentement, UTM, formulaire, aucun envoi de faux Lead. Mobile Safari/Chrome et desktop, son activable/coupable, autoplay silencieux, lecture hors écran suspendue, images/vidéo 200 et lecture MP4, performance avant/après (pas de régression notable LCP/CLS), accessibilité.
- Vérifier prix, stock, marque/source et absence de livraison. Comparer Vitamor avant/après et préserver son Worker et son catalogue. Ne pas modifier CRM partagé. Déployer exclusivement azarbio-pages après validations, sauvegarde et rollback ; si un point bloquant subsiste, NO-GO et rapport.
- Mettre à jour AGENTS.md et PROJECT_STATUS.md, fournir résultats, commit, version, captures et limites. Aucun changement de budget, campagne ou prix.

