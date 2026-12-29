# Frontend, Firebase et cache desktop

Le frontend effectue tous les appels HTTP. Electron ne démarre aucun serveur NestJS et n’appelle aucune API. Il expose par IPC uniquement le stockage local : identité, jetons, code haché, documents métier et file de synchronisation SQLite.

```text
React ── HTTP authentifié ──> NestJS ──> Firestore
  │
  └── IPC local ──> Electron ──> SQLite dans userData
```

Le backend refuse les pilotes SQLite et JSON. Comptes, sessions, inscriptions, prospects, objectifs, archives et reçus de synchronisation restent dans Firestore. Un échec Firebase interrompt la transaction ; aucun remplacement local n’est créé sur le serveur.

`packages/domain` expose les services et validations métier communs. Le desktop les utilise avec son adaptateur SQLite ; le serveur utilise l’adaptateur Firestore. SQLite stocke les documents et les commandes en attente dans une seule transaction. Les validations ne reposent pas sur des contraintes SQL différentes des règles serveur.

## Authentification et navigation

1. Le frontend envoie les identifiants au serveur et confie les deux jetons retournés au desktop pour conservation chiffrée dans `identity/sessions.sqlite`.
2. À l’ouverture de l’application, le frontend récupère le refresh token via IPC, appelle `/api/auth/refresh` avec verrouillage initial, puis stocke la paire renouvelée. Le code personnel à six chiffres déverrouille ensuite la session.
3. Le premier code est configuré en ligne. Sur un nouvel appareil, une première vérification en ligne permet de conserver son hash local. Le code n’est jamais comparé en clair dans React.
4. Si le serveur est inaccessible, le profil actif et le hash déjà présents dans SQLite permettent de travailler pendant les 72 heures suivant la dernière authentification ou le dernier renouvellement réussi. Travailler hors ligne ne prolonge pas ce délai. Un refus explicite du renouvellement interdit le repli hors ligne.
5. Les changements de route utilisent la session Zustand déverrouillée. Ils ne relancent ni le bootstrap ni la demande de code. Le renouvellement normal conserve l’état déverrouillé. Seuls un nouveau démarrage, une déconnexion ou une session réellement invalidée nécessitent une nouvelle authentification.

Cinq codes erronés provoquent un délai local de cinq minutes, conservé après redémarrage. La clé de chiffrement locale est protégée par le trousseau du système lorsqu’il est disponible ; sinon, le fichier de clé est accessible uniquement au compte système courant.

## Synchronisation des prospects et objectifs

Le frontend pilote l’envoi des commandes lors des modifications, au retour du réseau et toutes les 30 secondes tant que l’espace de travail est ouvert. Les lectures utilisent le cache et déclenchent une actualisation lorsque la dernière récupération date de plus de 15 secondes. Une indisponibilité du serveur laisse les données locales utilisables dans le délai autorisé.

Chaque commande possède un UUID, un auteur, les identifiants créés et les empreintes des versions modifiées. Le serveur revalide les droits et rejoue la même logique métier dans une transaction Firestore. Un reçu dans Firebase évite de rejouer une commande déjà reçue après une coupure. Les suppressions sont synchronisées comme les créations et modifications.

Si une version en ligne a changé, la commande est conservée et signalée comme conflit. Les commandes suivantes restent en attente. Le bouton « Réappliquer ma modification » demande une confirmation et recalcule les versions de base avant de réessayer. Le choix « Conserver la version en ligne » permet aussi d’écarter explicitement une commande en conflit, en conservant son archive dans SQLite avant de reprendre la récupération. Les autres commandes restent protégées. Les règles métier restent applicables : un objectif dont la semaine a commencé reste verrouillé, même si sa modification locale avait été préparée avant.

La récupération d’un instantané préserve les lignes touchées par des commandes en attente. Les autres lignes deviennent celles du serveur, y compris les suppressions. La fusion s’effectue dans la transaction SQLite afin de tenir compte des modifications saisies pendant la requête réseau.

## Configuration

- Serveur : `apps/backend/.env`, avec les identifiants Firebase, `JWT_SECRET`, `SUPER_ADMIN_CODE` et Resend.
- Frontend : `apps/frontend/.env`, avec `VITE_API_URL=https://votre-serveur/api` avant compilation.
- Desktop : aucun identifiant Firebase ni URL de backend. Le chemin de stockage provient de `app.getPath('userData')`.

La connexion à un projet Firebase réel nécessite sa configuration et un serveur joignable. Les vérifications automatisées utilisent exclusivement l’émulateur local du projet fictif `demo-imofast-tests`.
