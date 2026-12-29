# Suivi des appels et des rendez-vous

Les deux pages lisent maintenant les enregistrements réels et leurs relations avec les prospects. Les données de démonstration et les modifications conservées uniquement dans l’état React ont été retirées. Les contrôles du formulaire Rendez-vous utilisent les classes Tailwind, sans bloc CSS séparé.

## Appels

- Sélectionner un prospect enregistré ; son téléphone et sa localisation sont repris automatiquement. L’auteur est l’utilisateur de la session, sans choix d’un faux agent.
- Enregistrer le sens de l’appel, sa date, son heure, sa durée en minutes et secondes, ses notes et son résultat : intéressé, sans réponse, à rappeler, non intéressé, converti ou neutre.
- L’absence de réponse conserve le statut courant du prospect. Un contact intéressé passe en cours et une conversion clôture le prospect. Un prospect déjà conclu n’est pas rouvert automatiquement par un appel de suivi.
- Les appels planifiés et relances proviennent du calendrier. En ouvrant un créneau, son identifiant est lié au compte rendu : la clôture ne dépend donc pas seulement d’une correspondance approximative d’heure. Un créneau ne peut pas recevoir deux comptes rendus par accident.
- Une date et une heure de rappel créent une activité réelle de quinze minutes, dans la même transaction que le compte rendu. Un conflit d’horaire est expliqué et aucun enregistrement partiel n’est annoncé comme réussi.
- Les résultats et notes d’un compte rendu peuvent être corrigés avec contrôle de version. Une correction historique ne réécrit pas le statut actuel du prospect ; celui-ci reste modifiable depuis sa fiche.
- Les anciens appels conservent leurs données. Un sens d’appel absent reste explicitement non renseigné ; les résultats historiques sont présentés à partir des informations disponibles.

## Rendez-vous

La page propose les rendez-vous réels, leur recherche, les filtres de statut et de mode, ainsi que les vues par date et la liste complète. Elle inclut les propositions issues de la planification automatique.

La création sélectionne un prospect et permet le téléphone, la visioconférence ou le présentiel. Le lien ou le lieu est obligatoire pour les deux derniers modes. Le rendez-vous et son événement de calendrier sont créés ensemble.

Les états planifié, confirmé, terminé, manqué et annulé sont persistants. Le compte rendu est distinct des notes de préparation et reste modifiable pour une rencontre passée. Un report à une nouvelle date ou heure remet le rendez-vous à « planifié » ; il doit être reconfirmé. Un créneau occupé est refusé, y compris lors de la réactivation d’une rencontre annulée.

Les changements sont répercutés sur le calendrier et la date du prochain contact. Les anciennes rencontres sans événement lié sont reliées au calendrier lors de leur première modification, sans créer une deuxième rencontre.

Les agents consultent et modifient leurs rendez-vous autorisés ; les responsables disposent du périmètre de gestion. Un agent annule une rencontre pour conserver son historique. La suppression est réservée aux responsables.

## Stockage et conflits

Le frontend assure toutes les requêtes HTTP. Le desktop conserve le cache et la file durable dans SQLite ; le serveur conserve les données dans Firestore. Les nouveaux contrats de suivi utilisent les mêmes validations et services métier dans les deux adaptateurs.

Le suivi fonctionne hors ligne dans le délai d’accès déjà configuré. À la reconnexion, les commandes sont rejouées de façon transactionnelle et idempotente. Un refus en ligne conserve la modification locale et indique la raison.

Le panneau de synchronisation permet de consulter le contenu d’une modification en conflit, de la réappliquer, ou de choisir « Conserver la version en ligne ». Cette dernière action demande une confirmation, conserve une archive de la commande écartée dans le SQLite du desktop, puis récupère les données du serveur. Les autres modifications en attente restent protégées. Aucun conflit n’est masqué par un remplacement silencieux des données.

## Vérifications ciblées

Les scénarios sur SQLite temporaire et l’émulateur Firebase vérifient le compte rendu d’un appel planifié, le rappel réel, les corrections sans perte de date, le cloisonnement des agents, la liaison rendez-vous/calendrier, les comptes rendus, les mises à jour partielles, les conflits de report et leur abandon explicite. Les scénarios de planification automatique sont également conservés comme vérification de régression.
