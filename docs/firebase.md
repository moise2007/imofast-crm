# Stockage en ligne Firebase / Firestore

Le backend NestJS utilise **Cloud Firestore** en mode en ligne. Electron conserve SQLite pour le stockage local. Les deux modes passent par `StorageService` et les mêmes services et validations métier. Un échec Firebase ne déclenche jamais une écriture de remplacement dans SQLite.

## 1. Compléter le fichier serveur

Les variables sont préparées dans `apps/backend/.env`. Les secrets déjà présents ont été conservés. Compléter les trois valeurs suivantes à partir du compte de service Firebase :

```dotenv
STORAGE_DRIVER=firestore
FIREBASE_PROJECT_ID=identifiant-du-projet
FIREBASE_DATABASE_ID=(default)
FIREBASE_CLIENT_EMAIL=compte-serveur@identifiant-du-projet.iam.gserviceaccount.com
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nVOTRE_CLE_PRIVEE\n-----END PRIVATE KEY-----\n"
```

La clé doit être entourée de guillemets. Les séquences `\n` sont converties en retours à la ligne. Il s’agit des identifiants du **compte de service serveur**, pas de la configuration publique d’une application web Firebase (`apiKey`, `authDomain`, etc.). Aucune clé privée n’est nécessaire dans le frontend ou Electron.

Autre possibilité : laisser `FIREBASE_CLIENT_EMAIL` et `FIREBASE_PRIVATE_KEY` vides et renseigner `GOOGLE_APPLICATION_CREDENTIALS` avec le chemin absolu du fichier JSON de compte de service, situé hors du dépôt. Sur un serveur Google doté d’une identité de service, les identifiants par défaut (ADC) sont également acceptés sans fichier de clé.

Dans le projet Firebase choisi, créer/activer la base **Cloud Firestore** et donner au compte de service les droits IAM de lecture et écriture requis sur cette base. Si la base est nommée autrement que `(default)`, renseigner `FIREBASE_DATABASE_ID`.

## 2. Vérifier puis démarrer

Depuis la racine du dépôt :

```sh
pnpm --filter backend build
pnpm --filter backend firebase:check
pnpm --filter backend start:cloud
```

`firebase:check` effectue une requête de lecture réelle, sans créer de compte ou de document. Elle échoue si les identifiants manquent ou si la base n’est pas accessible. Le démarrage du backend vérifie également Firebase avant d’accepter les requêtes. Le contrôle dispose d’un délai de 10 secondes.

`GET /api/health/storage` renvoie le résultat du contrôle réel :

```json
{
  "success": true,
  "message": "Stockage disponible",
  "data": { "driver": "firestore", "status": "ok" }
}
```

Une indisponibilité renvoie HTTP 503. Aucune clé ni information de compte n’est incluse dans cette réponse.

Le serveur utilise uniquement Firestore. Electron ne démarre aucun backend. Les appels réseau sont effectués par le frontend, avec `VITE_API_URL`. SQLite appartient uniquement au desktop.

## 3. Accès des clients

Les clients appellent l’API NestJS authentifiée ; ils n’accèdent pas directement à Firestore. Pour utiliser un backend hébergé depuis le frontend, définir `VITE_API_URL=https://votre-serveur/api` avant sa compilation et autoriser l’origine du frontend dans `CORS_ORIGINS` côté serveur.

Le fichier `apps/backend/firebase/firestore.rules` refuse les accès directs depuis les SDK clients. Firebase Admin utilise les autorisations IAM du serveur. Le fichier `firebase.json` référence ces règles ; elles doivent être déployées sur le projet réel par son administrateur. Cette tâche n’a déployé aucune règle et n’a créé aucune ressource Firebase réelle.

Les données sont stockées dans `imofast_datasets`, avec des métadonnées versionnées et des sous-collections `chunks`. Ce format préserve les modèles déjà utilisés par les services, avec transactions multi-entités. Les gros documents sont découpés pour respecter la taille limite des documents Firestore. Une limite préventive de 8 Mio de contenu encodé par commit conserve une marge sous la limite de requête Firestore. Ce stockage n’expose pas de collections métier interrogeables directement depuis le client.

## 4. Tests sans identifiants réels

La CLI Firebase est installée comme dépendance de développement. Les tests utilisent uniquement l’émulateur local et le projet fictif `demo-imofast-tests` :

```sh
pnpm --filter backend test
pnpm --filter backend test:e2e
pnpm --filter backend test:firestore
```

Java 25 ou supérieur est requis pour l’émulateur utilisé par cette version de la CLI. Le premier lancement télécharge l’émulateur officiel. Aucun identifiant Firebase réel n’est requis. La suite refuse explicitement un projet réel ou une adresse d’émulateur non locale. Le port Firestore configuré est `127.0.0.1:8180`.

Les tests Firestore couvrent le stockage réel via le SDK Admin, la reconnexion, les validations, le rollback de plusieurs documents, les modifications concurrentes depuis deux connexions backend et les opérations HTTP authentifiées. Les tests n’envoient pas d’emails.

En production, ne pas définir `FIRESTORE_EMULATOR_HOST`. Le backend refuse une configuration de production qui vise l’émulateur.

## Synchronisation et sauvegardes

Les prospects et objectifs utilisent une file de commandes SQLite synchronisée par le frontend avec les routes `/api/sync/commands` et `/api/sync/snapshot`. Les droits et validations sont repris côté serveur ; les conflits restent visibles et les commandes déjà reçues ne sont pas rejouées. Voir [l’architecture](architecture-offline.md).

Les sauvegardes serveur sont également dans Firestore. Aucun répertoire de données ou de sauvegardes local n’est utilisé par le backend. Les anciens fichiers présents sur disque sont conservés ; ils ne sont pas effacés ni utilisés comme remplacement de Firebase.

La connexion au projet réel reste à vérifier après configuration de ses identifiants. Les tests utilisent le projet fictif et ne déploient aucune ressource réelle.
