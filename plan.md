# Plan visuel — Cabinet d’Orthophonie Imane Rghioui

## Craft Style Anchor
Editorial wellness photography with soft architectural light, warm sand, mineral blue and muted coral accents, tactile paper grain, quiet Moroccan coastal atmosphere, and clean negative space for copy.

## Chapitres
1. **Accueil / Tanger au calme** — Plan large extérieur, lumière bleue de fin d’après-midi, façade douce et horizon marin. Texte dans une poche calme à gauche; silhouette végétale et arche au premier plan chevauchent légèrement le bas du titre.
2. **Une approche qui écoute** — Intérieur chaleureux, lumière dorée de matin, espace de consultation et jeux de langage. Sujet principal détaché sur le plan moyen, cadre d’arche au premier plan.
3. **Un suivi lisible** — Bureau lumineux, lumière blanche de midi, carnet de suivi et calendrier abstrait sans texte dans le décor. Architecture détachée sur le plan moyen, bordure de fenêtre au premier plan.
4. **Prendre rendez-vous** — Finale plus intime, lumière de fin de journée, fauteuil et baie ouverte vers Tanger. Voile végétal au premier plan pour une transition zoom-through vers l’espace professionnel.

## Pipeline
- `z-scene`: environnements opaques 16:9, sans héro détaché.
- `z-mid`: sujet/architecture détaché, ancré en bas ou sur le côté, avec ombre de contact.
- `z-near`: arche, feuillage ou bordure de fenêtre transparente le long des bords extérieurs.
- Transitions par zoom-through d’arche et cross-dissolve, jamais de coupe horizontale nue.

## Design direction

- **Design Movement** : éditorial wellness méditerranéen, entre architecture marocaine, magazine indépendant et interface clinique calme.
- **Core Principles** : clarté avant densité, douceur sans infantilisation, profondeur progressive, gestes courts et rassurants.
- **Color Philosophy** : bleu minéral et vert pétrole pour la confiance, sable et crème pour la chaleur, corail comme signal d’action et de progrès.
- **Layout Paradigm** : narration verticale en chapitres pour la vitrine; panneau latéral persistant et surfaces de travail calmes pour l’espace professionnel.
- **Signature Elements** : arches comme motifs de passage, micro-typographie uppercase pour les repères, pilules de statut et accents corail pour l’action.
- **Interaction Philosophy** : chaque interaction doit expliquer l’étape suivante; les CTA ouvrent une action lisible ou une modale courte, sans friction décorative.
- **Animation** : translation opposée et dolly-zoom par plan au scroll, transitions par zoom-through, micro-élévation des boutons, respect de `prefers-reduced-motion`.
- **Typography System** : Georgia pour les titres éditoriaux et une sans-serif système pour l’interface, les données et les micro-libellés.
- **Brand Essence** : un cabinet chaleureux qui rend le suivi orthophonique plus lisible pour les familles et plus fluide pour la praticienne. Personnalité : attentive, précise, apaisante.
- **Brand Voice** : les headlines parlent avec calme et concret — « Redonner du sens à chaque mot. » / « On commence quand vous êtes prêt. »
- **Wordmark & Logo** : mot-symbole « imane » en serif avec trois barres verticales, comme trois rythmes de parole en progression.
- **Signature Brand Color** : corail doux `#E7896D`, utilisé uniquement pour les actions, les repères et les accents de confiance.

## Structure du projet

- `client/src/pages/Home.tsx` contient les quatre surfaces : vitrine, authentification, dashboard, et onglets de gestion.
- `client/src/index.css` porte le système visuel, le responsive, la composition parallax et les états de modales.
- `client/public/assets/` contient les trois assets Nano Banana 3 de la scène, du plan moyen et du plan avant.
- `client/public/manus-routes.json` décrit la route vitrine publique.
- `drizzle/schema.ts` et `server/` restent prêts à recevoir les tables et procédures métier branchées sur la base gérée.
