> Journal historique des étapes précédentes. Pour l’architecture actuelle (frontend réseau, desktop SQLite, serveur Firebase uniquement), voir [architecture-offline.md](architecture-offline.md).

# Audit backend — 11 décembre 2026

## Périmètre inspecté

Lecture de `apps/backend/src` : racine Nest, modules, contrôleurs, services, DTO, interfaces, enums, utilitaires, guards, stockage et tests ; configuration TypeScript, Vitest, pnpm, Nest et lancement Electron. Les valeurs secrètes des fichiers `.env` ne sont pas reproduites. L’authentification récente prime sur l’ancien accès par code de démonstration décrit dans `prompt.txt`.

## Diagnostic initial

| Domaine | Existant | Écarts constatés |
|---|---|---|
| Architecture | NestJS 12, ESM, 14 modules métier, Swagger `/api/docs`, health `/api/health` | Pas de module notifications ; health ne vérifie pas le disque |
| Authentification | Bcrypt, JWT, double confirmation email, approbation, super_admin, limitation des tentatives | Logout ne révoque pas le JWT côté serveur ; changement de mot de passe sans DTO ; paramètres de sécurité non appliqués |
| Autorisation | Guards JWT et rôles sur les mutations | Guard permissions défini mais non utilisé ; périmètre des données par agent à préciser et appliquer |
| Persistance | JSON, copie précédente, files d’écriture | Écriture directe non atomique ; lecture-modification-écriture non verrouillée pour la majorité des services ; fichier invalide remplacé silencieusement par défaut ; validation souvent limitée à Array.isArray |
| Sauvegardes | Routes créer/lister/restaurer/supprimer, confirmation et rôles | Création copie un fichier inexistant ; paramètres objets lus comme tableaux ; restauration copie la même archive dans chaque fichier ; noms de fichiers non confinés |
| Utilisateurs | CRUD, rôles, approbation et hashes exclus des réponses | Certaines entrées statut/pagination non validées ; hash accepté dans le DTO public de modification ; journal d’activité manquant |
| Prospects | CRUD, recherche/filtres/pagination, historique | Activités toujours vides ; doublons et références d’agents non vérifiés ; suppression peut laisser des relations orphelines ; historique embarque ses anciennes versions |
| Biens | CRUD, filtres, photos sous forme de chaînes, historique | Propriétaire non vérifié ; compteur de biens non synchronisé ; pas de gestion effective des fichiers photos |
| Appels | CRUD, dernier contact, statut et prochaine action du prospect mis à jour | Ancien statut fourni par le client ; plusieurs écritures sans transaction ; pas de création automatique d’activité ; édition non réconciliée avec le prospect |
| Rendez-vous | CRUD, statuts et filtres | Prospect non vérifié ; pas d’historique ni de contrôle des conflits à la création |
| Calendrier | CRUD, filtres, détection de chevauchement, synchronisations explicites | Synchronisations créent des événements de durée nulle et ne mettent pas à jour les existants ; bornes temporelles et corps sync non validés ; pagination à 1000 côté service |
| Objectifs | CRUD et calcul depuis les données | Objectifs collectifs attribués au créateur ; bailleurs comptent aussi les agences ; publications non filtrées par agent ; bornes de dates et limite de 1000 faussent certains totaux |
| Commissions | CRUD, paiements et soldes | Surpaiement accepté ; modification du montant utilise l’ancien montant pour le solde ; valeurs dérivées modifiables directement ; relations non vérifiées |
| Tableau de bord | Agrégats réels | Activités récentes et route activity retournent toujours [] ; rendez-vous plafonnés à 10 et confirmés exclus |
| Statistiques | Agrégats sur les données persistées | Pas de comparaison par période ; paiements partiels du mois mal représentés ; date de publication assimilée à la date de création |
| Paramètres | Trois fichiers objets et valeurs par défaut | Corps non validés, casts any ; sauvegarde automatique affichée comme active mais pas de planificateur |
| Electron | Processus backend, attente health, isolation, arrêt | Répertoire utilisateur Electron non transmis ; migration et packaging à finaliser |
| Tests | Six tests unitaires dont cinq sur l’authentification ; test e2e Hello World | Pas de couverture métier et stockage ; test e2e ne configure ni préfixe ni validation comme la production |

## Ordre de réalisation

1. **Socle de stockage et sauvegardes** : écritures atomiques, transactions sérialisées, récupération après interruption, rejet des corruptions, archives versionnées et restauration contrôlée ; tests avec fichiers temporaires.
2. **Cohérence métier** : relations prospects/biens/appels/rendez-vous, historique et activités réelles, suppression contrôlée, calendrier et conflits.
3. **Calculs** : paiements et commissions, objectifs individuels/collectifs, périodes et statistiques réelles.
4. **API et sécurité** : DTO de toutes les entrées, erreurs homogènes, révocation des sessions, permissions et journaux sensibles.
5. **Validation backend complète** : parcours HTTP CRUD, erreurs, redémarrage, restauration ; documentation des contrats.
6. **Frontend** : terminer et brancher les pages métier sur les API validées, en conservant thème, hooks et composants.
7. **Electron** : répertoire userData, migration sans écrasement, démarrage/arrêt et packaging ; tests globaux.

L’inscription avec envoi d’emails nécessite Internet ; les opérations commerciales locales doivent fonctionner hors ligne après authentification. Un backend partagé est nécessaire pour des approbations entre plusieurs postes.

## Mise à jour — 19 décembre 2026

Le document de mission et les dossiers backend, desktop et frontend ont été examinés avant le raccordement du parcours d’accès. L’audit confirme notamment que le frontend et Electron avaient leur propre simulation d’authentification, des jetons fictifs et une approbation locale automatique, indépendants de NestJS. L’ancienne route de redirection `/accueil` n’existait pas. Les builds frontend et desktop échouaient déjà sur des imports et types incohérents.

### Première fonctionnalité : inscription et accès

- Parcours frontend raccordé aux routes réelles via le repository, le service et les hooks existants ; suppression des simulations et de la restauration de sessions fictives au démarrage.
- Double OTP Resend valable 10 minutes ; envoi texte et HTML ImoFast, échappement HTML, prise en charge des deux noms de clé Resend. Aucun email réel envoyé pendant les tests.
- Renvoi des codes après une minute, invalidation des anciens codes et maintien du compteur de tentatives.
- Confirmation transactionnelle : compte agent en attente, conservation du hash initial, consommation de la demande et émission d’une référence de suivi limitée au statut.
- Approbation atomique par administrateur ; page Utilisateurs reliée à l’API, autorisation réelle côté backend et visibilité conditionnelle dans la navigation.
- JWT révoqués à la déconnexion et au changement de mot de passe par une version persistante ; validation du rôle et du statut courant à chaque requête.
- DTO public de modification d’utilisateur débarrassé des champs hash et dernière connexion ; validation du changement de mot de passe raccordée à son DTO.
- Préfixe, validation et erreurs API configurés de la même façon dans l’application et les tests HTTP.

### Persistance et desktop

- SQLite natif Node devient le stockage backend local par défaut. `StorageService` conserve les règles et validations dans les services NestJS. Les écritures d’une opération métier sont validées avant un commit SQLite atomique.
- Import des anciens JSON une seule fois par document, sans effacer les fichiers originaux ni remplacer les données SQLite déjà présentes.
- Mode `STORAGE_DRIVER=firestore` disponible via le SDK officiel Firebase Admin : mêmes services et fonctions de validation, transactions serveur et découpage des gros documents. Ce mode est testé avec un double du SDK, pas avec un projet Firebase réel.
- Electron transmet les dossiers persistants `userData`, conserve les anciens fichiers, empêche le lancement simultané de deux instances et compile de nouveau après correction des imports et des types date/heure.
- Les archives restaurées invalident les références d’approbation et font avancer la version des sessions des comptes.

### Vérifications de cette tranche

Tests de stockage JSON, SQLite, concurrence, rollback, sauvegardes, adaptateur Firestore, double code, expiration, verrouillage, renvoi, approbation et transport Resend. Tests HTTP avec contrôleurs/DTO/guards réels et SQLite temporaire ; seul l’expéditeur email est remplacé. Les comptes sont retrouvés après redémarrage du backend et les anciens JWT refusés après déconnexion. Les builds backend, frontend et Electron sont exécutés. L’écran d’accès React a été chargé dans Chromium headless ; le parcours utilisateur interactif complet n’a pas été automatisé dans le navigateur.

Résultats finaux de la tranche : **26 tests unitaires/service réussis et 2 tests HTTP réussis**, builds backend et Electron réussis. Build frontend réussi ; avertissement de taille de bundle maintenu visible. Les serveurs et le profil Chromium temporaires utilisés pour les vérifications ne sont pas des services de production.

### Limites et travail restant

La mission complète n’est pas terminée. Les services métier existants n’ont pas été déclarés finalisés par ces changements : les écarts du diagnostic initial sur prospects, objectifs, calendrier, biens, commissions, paramètres et statistiques restent à traiter et à tester.

La base SQLite historique d’Electron reste distincte et conservée. Ses prospects, appels et activités doivent encore migrer vers les services backend communs. Aucun mécanisme de synchronisation SQLite ↔ Firebase n’est annoncé comme opérationnel : il reste à implémenter une file durable, l’identification des mutations, les reprises, les suppressions propagées et les conflits. L’approbation entre postes exige actuellement le même backend partagé.

Le test sur Firebase réel nécessite un projet et des identifiants de service côté serveur. Le packaging Electron complet, les tests sur poste final et les migrations des anciens modèles métier restent à vérifier. Le build frontend signale encore un bundle JavaScript volumineux.

### Ordre des tranches suivantes

1. Prospects : contrat adapté aux champs frontend existants, validation commune, historique, recherche, filtres, pagination, relations et migration SQLite historique.
2. Objectifs : calculs individuels et collectifs sur les données réelles, bornes de périodes et volumes sans troncature.
3. Planification automatique des appels et rendez-vous : priorités, plages de travail, disponibilités, reports, absence de doublons et idempotence après redémarrage.
4. Calendrier : centralisation, durées, conflits et synchronisation des modifications.
5. Biens en conservant l’interface existante.
6. Gestion complète des utilisateurs et permissions au-delà de l’approbation initiale.
7. Commissions et paiements contrôlés.
8. Paramètres, sauvegardes et restauration depuis l’interface.
9. Tableau de bord et statistiques sur données réelles.

La synchronisation hors ligne/en ligne doit être intégrée et testée pour chaque tranche métier, puis vérifiée sur deux postes avec coupure réseau et modifications concurrentes. Les secrets Firebase Admin restent exclusivement sur le backend hébergé.

## Tranche suivante — configuration du stockage Firebase en ligne

- Le `.env` backend sélectionne désormais `STORAGE_DRIVER=firestore` et contient les champs Firebase à compléter, sans modification des autres secrets. SQLite reste imposé au backend local d’Electron.
- Authentification Firebase Admin par champs de compte de service dans `.env`, fichier JSON externe ou identité de service ADC ; base Firestore nommée configurable.
- Vérification réelle de connexion en lecture seule au démarrage, fermeture des clients SDK et absence de repli silencieux sur SQLite.
- Commandes `start:cloud` et `firebase:check` (`start:local` a été retirée) ; endpoint public de disponibilité `/api/health/storage` sans données sensibles.
- Configuration d’émulateur et règles Firestore refusant les accès directs des clients ; règles non déployées sur un projet réel.
- Validation sur l’émulateur officiel avec le vrai SDK Admin : reconnexion, validation, rollback multi-documents, concurrence entre deux connexions, CRUD HTTP avec authentification et révocation.
- Résultats : 34 tests unitaires/service, 2 tests HTTP SQLite et 5 tests Firestore réussis. Builds backend et desktop réussis. Les processus de test arrêtent leur émulateur après exécution.

La connexion au projet réel attend les identifiants que l’utilisateur ajoutera dans `.env`. La synchronisation bidirectionnelle SQLite ↔ Firestore reste une tranche séparée. Voir [la procédure Firebase](firebase.md).

## Tranche prospects — 19 décembre 2026

Gestion des prospects raccordée au backend commun SQLite/Firestore, en conservant les champs de l’interface. Validation, doublons, recherche/pagination, attribution, périmètre des agents, historique, appels et suivis manuels vérifiés. La fiche lit ses biens et activités réels. L’ancienne base Electron est importable explicitement en lecture seule, avec reprise des historiques et rollback en cas d’erreur. Les anciens IPC de données ne sont plus exposés au renderer et la migration destructive des activités a été neutralisée.

Le parcours a aussi été exécuté dans Chromium sur une base temporaire, avec vérification de l’état enregistré via l’API. Voir [la documentation prospects](prospects.md). Prochaine tranche métier : **objectifs**, avant la planification automatique et le calendrier global. La synchronisation locale/en ligne reste distincte et n’est pas annoncée comme achevée.
