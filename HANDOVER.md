# Remise du site : ce qui appartient au cabinet, et comment ça marche

Ce document répond aux questions de la cliente sur la propriété, le domaine, l'hébergement, le référencement,
la maintenance, l'autonomie et la sécurité. Les points entre crochets **[ … ]** sont des décisions
commerciales ou des montants à confirmer : ils ne sont volontairement pas inventés ici.

## 1. Propriété

| Élément | Où il se trouve | À remettre à la cliente |
|---|---|---|
| Code source complet | Dépôt GitHub du projet | Transfert du dépôt à son compte GitHub, ou archive `.zip` complète |
| Site en ligne | Projet Vercel | Transfert du projet vers son compte Vercel (ou redéploiement depuis son dépôt) |
| Base de données (rendez-vous, patients, textes, photos) | Neon (Postgres) | Transfert de la ressource vers son compte Neon, ou export + import |
| Nom de domaine | Bureau d'enregistrement | Enregistré **à son nom** dès l'achat (voir 2) |
| Données | Base de données | Bouton « Télécharger une sauvegarde » dans Réglages |

Le code n'utilise aucun service payant ni aucune clé tierce : tout fonctionne avec un hébergeur et une base Postgres.
Il peut donc être redéployé n'importe où (Vercel, ou n'importe quel serveur avec Docker, voir `docker-compose.yml`).

## 2. Nom de domaine

- Le site est aujourd'hui sur une adresse provisoire du type `*.vercel.app`.
- Recommandé : un `.ma` ou un `.com` **enregistré au nom de la cliente**, avec son email, pour qu'elle en garde le contrôle.
  Coût annuel : **[à vérifier chez le bureau d'enregistrement choisi]**, payé directement par la cliente.
- Une fois le domaine acheté :
  1. L'ajouter au projet Vercel (Settings → Domains) et configurer les DNS indiqués.
  2. Définir la variable `SITE_URL` (ex. `https://cabinet-rghioui.ma`) : liens canoniques, plan du site et images de partage l'utilisent.
  3. Redéployer.

## 3. Hébergement et frais récurrents

- **Site** : Vercel. **Base de données** : Neon (Postgres géré, connexion chiffrée).
- Attention : le plan gratuit de Vercel (« Hobby ») est prévu pour un usage **non commercial**. Pour le site d'un cabinet, prévoir
  soit le plan Pro (**[montant à vérifier sur vercel.com/pricing]**), soit un petit serveur avec Docker (**[montant selon l'hébergeur]**).
- Frais récurrents possibles : domaine (annuel), hébergement, base de données si elle dépasse l'offre gratuite,
  maintenance **[si choisie]**. Aucun autre abonnement n'est nécessaire.

## 4. Référencement (SEO)

Inclus :
- un titre et une description propres à chaque page (modifiables dans « Contenu du site → Google »),
- une page dédiée par trouble (dyslexie, aphasie, bégaiement, etc.) pour les recherches locales,
- plan du site (`/sitemap.xml`), `robots.txt`, données structurées (cabinet médical, adresse, téléphone, horaires),
- balises de partage (aperçu sur WhatsApp, Facebook, etc.), site rapide et adapté au mobile.

À faire une fois le domaine en place :
1. Créer la propriété sur **Google Search Console**, choisir la méthode « balise HTML », copier la valeur `content="…"`
   dans la variable `GOOGLE_SITE_VERIFICATION`, redéployer, puis valider.
2. Envoyer `https://<domaine>/sitemap.xml` dans Search Console.
3. Compléter la fiche **Google Business Profile** (Google Maps) du cabinet : c'est ce qui pèse le plus pour la recherche locale.

Non inclus / non garanti : la position dans Google (elle dépend du temps, de la concurrence et des avis), la rédaction continue
de nouveaux contenus, la gestion de la fiche Google Maps.

## 5. Autonomie : ce que la cliente peut modifier seule

Depuis l'espace professionnel :
- **Contenu du site** : tous les textes de l'accueil, de « Notre approche », « Le cabinet » et « Contact »; l'intégralité des pages
  « troubles » (titres, présentation, signes, étapes, questions fréquentes); les **photos d'en-tête** de chaque page (avec réglage du cadrage);
  les titres et descriptions affichés sur Google.
- **Réglages** : horaires, types de rendez-vous et durées, règles de réservation, coordonnées, lien Google Maps, congés et fermetures.
- **Rendez-vous et patients** : agenda, création, déplacement, annulation, dossiers, journal des séances.
- **Mot de passe** : modifiable à tout moment (Réglages → Mon mot de passe).
- **Sauvegarde** : téléchargement de toutes ses données (Réglages).

Ne se modifie pas depuis l'espace (demande au développeur) : la mise en page et le design, l'illustration de Tanger de l'accueil,
les images de partage réseaux sociaux (`/og`), les mentions légales et la politique de confidentialité.

## 6. Sécurité

- HTTPS partout, `Strict-Transport-Security`, politique de sécurité de contenu (CSP) stricte, pas de script tiers.
- Espace professionnel : mot de passe haché (scrypt), cookie de session `HttpOnly` + `Secure` + `SameSite=Lax`, blocage après essais répétés.
- Réservation : limite d'envois par adresse (anti-spam), impossibilité de réserver deux fois le même créneau (garantie par la base).
- Photos envoyées : types vérifiés sur le contenu réel du fichier (WebP/JPEG/PNG), taille limitée, origine contrôlée, pas de SVG.
- Données patients visibles uniquement après connexion; le site public ne collecte que nom, téléphone, email facultatif et message.
  Aucun traceur publicitaire ni cookie d'analyse.
- Données de santé et loi marocaine n° 09-08 : la page « Confidentialité » du site s'y réfère. Les formalités auprès de la CNDP
  incombent au cabinet : **[à confirmer avec la CNDP ou un juriste]**.
- Sauvegardes : Neon propose une restauration à un point dans le temps selon l'offre (**[à vérifier]**); en complément, la cliente peut
  télécharger une sauvegarde depuis Réglages (conseillé : chaque mois, conservée hors du site).

Limite connue : changer le mot de passe depuis l'espace n'interrompt pas les sessions déjà ouvertes (elles expirent seules).
Pour déconnecter tout le monde immédiatement, changer la variable `SESSION_SECRET`.

## 7. Maintenance (à définir)

**[Durée du support après la mise en ligne, contenu (corrections, mises à jour de sécurité, petites modifications), délai de réponse, tarif ensuite.]**

Tâches récurrentes si une maintenance est proposée :
- mises à jour des dépendances et correctifs de sécurité (`pnpm audit`, `pnpm update`), puis tests (`pnpm test`) et redéploiement;
- vérification mensuelle du site et d'une réservation de test (à annuler ensuite);
- renouvellement du domaine.

## 8. Délais, paiement

**[Délai de mise en ligne, modalités de paiement (acompte / solde), frais supplémentaires éventuels.]**

## Annexe : variables de configuration

| Variable | Rôle |
|---|---|
| `DATABASE_URL` | Base Postgres (fournie par Neon) |
| `OWNER_EMAIL`, `OWNER_PASSWORD_HASH`, `SESSION_SECRET` | Connexion de la cliente (le mot de passe peut ensuite être changé depuis l'espace) |
| `SITE_URL` | Adresse publique (liens canoniques, plan du site) |
| `GOOGLE_SITE_VERIFICATION` | Valeur de la balise Search Console (facultatif) |
| `NOTIFY_WEBHOOK_URL`, `NOTIFY_INCLUDE_DETAILS` | Alerte à chaque réservation (facultatif) |
| `DB_POOL_SIZE` | Taille du pool de connexions (3 conseillé sur Vercel) |
