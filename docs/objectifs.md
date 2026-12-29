# Planification des objectifs

La page Objectifs n’utilise plus de semaines ni de progressions de démonstration. `GET /api/weekly-plans`, `POST /api/weekly-plans` et `PATCH /api/weekly-plans/:id` gèrent les planifications personnelles. Le desktop exécute les mêmes validations et services avec SQLite ; le frontend synchronise les commandes avec Firebase.

Une planification est rattachée à une date réelle de lundi et à son dimanche, plutôt qu’à un décalage relatif qui changerait chaque semaine. Une seule planification par utilisateur et lundi est autorisée. Les catégories doivent être distinctes et les cibles être des entiers positifs. La création et la modification sont verrouillées dès le début de la semaine, côté interface et services métier.

Les dix catégories de l’interface sont conservées. La progression se recalcule à partir des appels enregistrés, créations de prospects, changements de statut, biens publiés, rendez-vous et paiements de commissions. Les conversions correspondent au passage à « conclu », la qualification au passage « en cours ». Les relances correspondent aux appels à un prospect déjà suivi. Le compteur de transactions correspond aux biens dont une commission a été entièrement réglée dans la semaine ; aucun dossier de transaction fictif n’est créé.

Les montants de commissions proviennent des lignes de paiements datées. Les graphiques mensuels regroupent les semaines planifiées ; une période sans planification ne reçoit aucune progression inventée. Sans activité enregistrée, les progressions restent à zéro.

Les routes historiques `/api/objectives` restent disponibles pour les objectifs individuels ou collectifs, hebdomadaires ou mensuels. La page de planification hebdomadaire est personnelle ; elle ne propose pas encore une interface d’affectation d’objectifs collectifs.

Une modification hors ligne est durable et visible immédiatement. Elle n’est annoncée comme synchronisée qu’après réception du serveur. Un conflit, y compris une semaine devenue verrouillée avant la reconnexion, conserve la commande et affiche la raison du refus.
