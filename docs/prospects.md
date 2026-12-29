# Gestion des prospects — 19 décembre 2026

## Fonctionnement

La liste et la fiche utilisent les services du frontend. Le frontend appelle l’API NestJS authentifiée pour synchroniser les modifications avec Firebase et utilise le cache SQLite du desktop hors ligne. Le desktop ne fait aucun appel réseau. Les règles métier communes sont réutilisées avec les deux adaptateurs de stockage. Voir [l’architecture](architecture-offline.md).

Les champs conservés comprennent l’identité ou le nom d’agence, les six profils déjà proposés par l’interface, les deux téléphones, l’email, le pays/région/ville/quartier/adresse, le sexe et l’âge, la source, la priorité, le statut, les biens déclarés, les notes et l’attribution à un responsable. Les catégories immobilières détaillées déjà présentes côté backend ne sont pas remplacées lors d’une modification sans changement des catégories dans le formulaire.

La création demande au moins un nom, un prénom ou un nom d’agence et un téléphone valide. Les numéros camerounais locaux à neuf chiffres sont normalisés en `+237` lorsque le pays indique le Cameroun. Les espaces et séparateurs usuels sont retirés, les emails sont normalisés et les doublons de téléphone ou d’email sont refusés. Les nombres entiers, les catégories et les statuts sont validés côté serveur.

Recherche, filtres, tri et pagination sont traités côté backend. La recherche porte aussi sur l’agence et la localisation, sans tenir compte de la casse et des accents. La date de fin d’un filtre journalier inclut toute la journée. Les statistiques des prospects et les compteurs de la liste utilisent les données enregistrées.

## Permissions

- Un agent voit et modifie ses prospects attribués ; les nouveaux prospects lui sont attribués par défaut. Un ancien prospect sans responsable reste accessible à son créateur connu.
- Les administrateurs et responsables peuvent consulter l’ensemble des prospects et les attribuer à un utilisateur actif.
- L’historique, les activités et les appels associés suivent le même périmètre d’accès. L’identité du responsable d’un nouvel appel est prise dans la session serveur.
- Seuls les administrateurs et responsables peuvent supprimer un prospect. La suppression est refusée si des biens, appels, rendez-vous, commissions ou événements y sont encore associés. Les confirmations existantes restent utilisées dans l’interface.

Ces permissions concernent les routes prospects et appels traitées dans cette tranche ; les autres modules de l’application ont leur propre finalisation prévue.

## Fiche et suivis manuels

La fiche charge les appels, rendez-vous, événements et biens réellement associés. Elle permet de modifier les informations complètes et d’afficher l’historique des modifications, sans y recopier récursivement les anciennes versions.

Un appel enregistré conserve son résultat et son résumé, calcule l’ancien statut à partir du prospect côté serveur, met à jour le nouveau statut et la dernière date de contact, puis ajoute l’action à l’historique. Un appel ancien ne fait pas reculer la date du dernier contact. L’ancienne valeur de statut fournie par un client n’est pas considérée comme une source fiable.

La planification **manuelle** depuis la fiche crée un événement du calendrier et, pour un rendez-vous, le rendez-vous associé dans la même transaction. Les rencontres peuvent être physiques, en visioconférence ou téléphoniques, comme dans le formulaire existant. Les créneaux occupés sont refusés ; le lieu ou lien est requis pour les rendez-vous physiques/visio. Terminer ou annuler le suivi met à jour l’événement, le rendez-vous et le prochain contact.

La planification automatique liée aux objectifs reste la tranche suivante après les objectifs. Les pages globales Calendrier, Appels et Rendez-vous ne sont pas déclarées finalisées par ce raccordement de la fiche.

## Ancienne base Electron

Electron expose les commandes de fenêtre et le stockage local par IPC. Le frontend pilote les requêtes réseau et la synchronisation. La migration SQL qui supprimait les activités a été rendue non destructive, et aucune ancienne base n’est supprimée au démarrage.

Le desktop détecte le fichier historique dans son propre répertoire `userData/database/imofast.db`. Si des données sont détectées, les administrateurs et responsables disposent dans la page Prospects d’un bouton **Importer l’ancienne base** avec confirmation.

L’import ouvre la source en lecture seule et utilise les validations backend. Les champs, dates, appels et activités liés aux prospects sont repris dans le nouveau stockage. Les variantes historiques `date/time`, `callDate/callTime`, `activityDate/activityTime` et `dateActivite` sont reconnues. Les identifiants sont reliés par une table d’import afin de ne pas réimporter deux fois les mêmes enregistrements.

Un doublon ou une donnée invalide annule toute la transaction : aucun import partiel n’est annoncé comme réussi. La source est conservée et des archives versionnées de ses champs sont enregistrées dans `legacy-prospect-data.json`, via le stockage configuré. Les activités sans prospect restent conservées dans cette archive et dans la source ; aucune relation n’est inventée.

Les anciens comptes locaux ne donnent aucun rôle ni accès par simple import. Les prospects importés sont attribués à l’utilisateur autorisé qui effectue l’import, puis peuvent être réattribués. Les identifiants historiques de créateurs sont conservés pour provenance. Lorsque l’ancien statut avant un appel ou son auteur ne peut pas être reconstitué, l’information reste explicitement non renseignée.

Le serveur ne lit aucun fichier SQLite local. Le frontend transmet les données de l’import par une commande synchronisée ; le serveur revalide le contenu et conserve les archives dans Firebase. Aucun chemin local n’est transmis.

## Principales routes

| Route | Usage |
| --- | --- |
| `GET /api/prospects` | Recherche, filtres, tri, pagination et périmètre utilisateur |
| `POST /api/prospects` | Création validée et attribution initiale |
| `GET /api/prospects/:id` | Fiche réelle, HTTP 404 si absente ou inaccessible |
| `PATCH /api/prospects/:id` | Modification et attribution contrôlées |
| `PATCH /api/prospects/:id/status` | Changement de statut validé |
| `DELETE /api/prospects/:id` | Suppression protégée, HTTP 409 si relations |
| `GET /api/prospects/:id/history` | Historique de la fiche |
| `GET /api/prospects/:id/activities` | Appels, rendez-vous, calendrier et biens associés |
| `GET /api/prospects/stats` | Compteurs réels, filtrés selon les droits |
| `GET /api/prospects/statistics` | Répartitions et séries par période |
| `POST /api/prospects/:id/calls` | Appel associé et mise à jour de la fiche |
| `POST /api/prospects/:id/follow-ups` | Suivi manuel avec détection de conflit |
| `PATCH /api/prospects/:id/follow-ups/:activityId` | État du suivi et du rendez-vous lié |
| `GET /api/prospects/legacy-import` | Détection de l’ancienne base, réservée aux responsables |
| `POST /api/prospects/legacy-import` | Import transactionnel explicite |

## Vérifications

- Tests unitaires et avec SQLite réel : validation, doublons concurrents, attribution, périmètre agent, historique non récursif, dernier contact, suppression protégée et import non destructif/idempotent.
- Contrats frontend : conversion des champs français, pagination, effacement des champs facultatifs et absence d’identité utilisateur imposée par le renderer.
- Tests HTTP réels : création, lecture, modification, attribution, validation, permissions, suppression, appels et suivis manuels.
- Émulateur Firestore officiel : mêmes services et DTO, persistance, rollback, concurrence et CRUD HTTP.
- Chromium avec base temporaire : connexion, création et modification d’une agence, enregistrement d’un appel, planification et clôture d’un rendez-vous ; données relues via l’API après les actions.
- Builds backend, frontend et Electron.

Les tests n’utilisent pas les bases existantes ni les identifiants Firebase réels. La synchronisation des prospects et des objectifs est raccordée. La génération automatique des appels et le packaging desktop complet restent des étapes distinctes.
