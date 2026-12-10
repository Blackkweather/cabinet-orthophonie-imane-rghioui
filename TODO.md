# TODO — Cabinet d’Orthophonie Imane Rghioui

- [x] **Vitrine immersive multi-plans** — Construire un site web avec une scène plein écran et des visuels transparents séparés en plans foreground, midground et background, avec translation, scale et transitions pilotées par le scroll; inclure un hero, l’approche du cabinet, le lieu et un CTA de rendez-vous.
- [x] **Réservation et navigation vitrine** — Rendre fonctionnels les CTA « Prendre rendez-vous », les ancres de navigation, la modale de choix de créneau et les retours vers l’espace professionnel.
- [x] **Panneau d’authentification** — Fournir une page de connexion professionnelle responsive avec email, mot de passe, affichage/masquage du mot de passe, message de protection des données et entrée vers le dashboard.
- [x] **Dashboard de gestion du cabinet** — Fournir une vue d’ensemble avec patients actifs, rendez-vous, prescriptions à revoir, activité et rendez-vous du jour; ajouter la navigation vers Patients, Prescriptions et Agenda.
- [x] **Gestion des patients** — Afficher une liste de patients avec recherche, statuts, âge, objectif de suivi et CTA de création de dossier avec formulaire.
- [x] **Prescriptions et agendas** — Afficher les documents de prescriptions et une vue semaine de l’agenda avec rendez-vous colorés par type et créneau vide.
- [x] **Responsive et accessibilité de base** — Adapter la vitrine, l’auth et le dashboard aux écrans mobiles, conserver des boutons et libellés accessibles, et fournir des états lisibles pour les interactions.
- [x] **Build et serving** — Servir le site depuis le serveur Express (port configurable), servir les assets parallax depuis `client/public/assets`, et faire passer `pnpm check` / `pnpm build`.

## Suite backend recommandée

- Remplacer les données de démonstration par les tables Drizzle `patients`, `prescriptions`, `appointments` et `audit_logs`.
- ~~Connexion~~ : connexion propriétaire auto-hébergée faite (email + mot de passe haché, cookie de session httpOnly). Reste à protéger les futures procédures serveur avec `adminProcedure`.
- Ajouter les mutations tRPC pour créer, modifier et archiver dossiers, prescriptions et rendez-vous.
