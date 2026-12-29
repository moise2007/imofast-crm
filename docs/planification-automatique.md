# Planification automatique des appels et rendez-vous

Depuis **Objectifs**, ouvrir « Proposer les appels et rendez-vous de cette semaine », ou utiliser **Calendrier → Planifier automatiquement depuis mes objectifs**.

Choisir une semaine d’objectifs, les jours de travail, les horaires, la pause, la durée des appels et rendez-vous, ainsi que le maximum quotidien. Le fuseau utilisé est celui du Cameroun (`Africa/Douala`). La proposition peut ensuite être vérifiée avant son ajout au calendrier.

## Règles

- La planification est personnelle : seuls les prospects attribués à l’utilisateur, ou créés par lui sans attribution, sont retenus. Les prospects conclus sont exclus.
- Les relances échues passent avant les autres contacts, puis les priorités urgente, haute, moyenne et basse sont prises en compte. Un prochain contact fixé plus tard n’est pas avancé.
- Les rendez-vous proposés concernent les prospects « en cours ». Ce sont des propositions de rendez-vous téléphoniques, à confirmer avec les contacts. Aucun appel réel, email ou invitation n’est envoyé.
- Les relances sont un sous-ensemble des appels : le moteur calcule le reste à couvrir pour chacune des deux cibles, puis réserve des contacts déjà suivis pour la cible de relance. Un appel ne compte pas deux fois. Les appels enregistrés et les appels déjà planifiés sont déduits ; les rendez-vous déjà présents sont également déduits de leur cible.
- Une proposition contient au plus une nouvelle activité par prospect. Elle évite les suivis du même type déjà actifs dans la semaine.
- Les créneaux sont répartis entre les jours de travail, hors pause, sans chevauchement avec le calendrier ou les rendez-vous existants. La limite quotidienne tient aussi compte des activités déjà présentes.
- Une proposition contient au maximum 100 nouvelles activités. Les objectifs qui restent à couvrir sont affichés ; le logiciel n’invente pas de prospects pour les atteindre.

Une seconde génération tient compte du planning déjà ajouté. Une modification concurrente des données provoque une demande d’actualisation de la proposition ; aucun ajout partiel n’est conservé.

## Calendrier réel

Les vues jour, semaine et mois lisent les activités enregistrées, sans données de démonstration. La création, modification, suppression et les changements de statut sont persistants. Les rendez-vous liés sont modifiés dans la même transaction et la date du prochain contact est recalculée. Une modification depuis un brouillon périmé est refusée afin de conserver les changements effectués entre-temps sur un autre poste.

Un rendez-vous manuel peut être téléphonique, en visioconférence ou en personne. Un lien ou une adresse est nécessaire pour les deux derniers modes. Le détail donne accès à la fiche du prospect pour renseigner le compte rendu d’un appel. Ce compte rendu clôture le créneau d’appel actif correspondant le même jour, en choisissant le créneau le plus proche de l’heure renseignée. Marquer simplement une activité « terminée » ne crée pas un faux compte rendu.

## Stockage et synchronisation

Le frontend effectue les requêtes réseau. Le desktop exécute la même logique métier sur son SQLite et conserve les commandes hors ligne. Le serveur utilise uniquement Firestore.

L’ajout de toute une proposition et ses mises à jour de prospects sont atomiques dans SQLite. La commande est rejouée et revalidée dans une transaction Firestore, avec un reçu empêchant les doubles ajouts après une coupure. Un conflit conserve la modification locale dans la file visible de synchronisation.

Routes principales :

- `POST /api/calendar/automatic/preview` : proposition sans écriture.
- `POST /api/calendar/automatic/apply` : revalidation et ajout atomique.
- `GET /api/calendar?dateFrom=YYYY-MM-DD&dateTo=YYYY-MM-DD` : activités visibles.
- `POST /api/calendar`, `PATCH /api/calendar/:id`, `DELETE /api/calendar/:id` : gestion des activités.
- `PATCH /api/calendar/:id/status` : état de l’activité et du rendez-vous lié.

Les vérifications ciblées utilisent exclusivement l’émulateur Firebase et une base SQLite temporaire. Elles couvrent les quotas, horaires, pauses, absence de doublons, relecture du calendrier, synchronisation identique, compte rendu lié, conflits concurrents et protection du calendrier d’un autre agent.
