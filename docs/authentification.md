# Authentification ImoFast

Le frontend appelle l’API ; le desktop conserve les informations locales dans SQLite. Voir [le parcours et la synchronisation](architecture-offline.md).

## Inscription

`POST /api/auth/register` envoie deux codes distincts par Resend, au demandeur et à l’administrateur configuré. Ils expirent au bout de dix minutes. Cinq erreurs bloquent la demande ; le renvoi est limité à une fois par minute et invalide les anciens codes.

`POST /api/auth/confirm` vérifie les codes et crée un agent en attente. Il retourne des jetons restreints à l’approbation et un reçu opaque, conservés localement. Ces jetons ne donnent pas accès aux données métier. Après approbation, le frontend renouvelle les jetons et propose de configurer le code personnel à six chiffres.

Le premier super administrateur utilise le secret serveur `SUPER_ADMIN_CODE`. Son compte est actif immédiatement et sa session passe également par la configuration du code personnel.

## Jetons et code personnel

Le jeton d’accès dure quinze minutes. Le refresh token, valable trente jours, est opaque et renouvelé à chaque utilisation ; seul son hash est conservé dans Firestore. La réutilisation d’un ancien refresh token révoque la session correspondante.

Au démarrage, le frontend renouvelle la session puis demande le code personnel. Le desktop vérifie le hash local ; en ligne, le frontend fait également vérifier le code par le serveur. Le jeton initial ne permet pas d’utiliser les routes métier avant ce déverrouillage.

Routes : `POST /api/auth/login`, `/refresh`, `/access-code` (première configuration), `/verify-access-code`, `/logout` ; `GET /api/auth/me`. Le changement de mot de passe et la déconnexion révoquent les sessions précédentes du compte.

Les changements de page ne demandent aucune nouvelle authentification. Le renouvellement pendant l’utilisation conserve la session déverrouillée. Le mode hors ligne conserve un délai de 72 heures, sans prolongation par l’activité locale.

## Configuration

Compléter uniquement le `.env` serveur avec Firebase, les secrets JWT et super administrateur, Resend et les origines CORS. Le frontend reçoit seulement `VITE_API_URL`. Aucun compte de service n’est transmis aux clients.
