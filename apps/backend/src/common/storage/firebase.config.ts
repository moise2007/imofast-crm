export class FirebaseConfigurationError extends Error {}

export interface FirebaseConnectionConfig {
  projectId: string;
  databaseId: string;
  emulatorHost?: string;
  clientEmail?: string;
  privateKey?: string;
}

/** Only the backend reads these values. Never expose them through an API response. */
export function readFirebaseConfig(
  env: NodeJS.ProcessEnv = process.env,
): FirebaseConnectionConfig {
  const projectId = env.FIREBASE_PROJECT_ID?.trim();
  if (!projectId || !/^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(projectId)) {
    throw new FirebaseConfigurationError(
      'Renseignez FIREBASE_PROJECT_ID dans le .env du backend (identifiant du projet Firebase).',
    );
  }
  const databaseId = env.FIREBASE_DATABASE_ID?.trim() || '(default)';
  if (
    databaseId !== '(default)' &&
    !/^[a-z][a-z0-9-]{2,61}[a-z0-9]$/.test(databaseId)
  ) {
    throw new FirebaseConfigurationError(
      'FIREBASE_DATABASE_ID invalide : utilisez (default) ou l’identifiant de la base Firestore.',
    );
  }
  const emulatorHost = env.FIRESTORE_EMULATOR_HOST?.trim() || undefined;
  if (
    emulatorHost &&
    (!/^(127\.0\.0\.1|localhost|\[::1\]):\d{1,5}$/.test(emulatorHost) ||
      Number(emulatorHost.split(':').at(-1)) > 65535 ||
      Number(emulatorHost.split(':').at(-1)) === 0)
  ) {
    throw new FirebaseConfigurationError(
      'FIRESTORE_EMULATOR_HOST doit désigner un émulateur local, par exemple 127.0.0.1:8180, sans http://.',
    );
  }
  if (emulatorHost && env.NODE_ENV === 'production') {
    throw new FirebaseConfigurationError(
      'FIRESTORE_EMULATOR_HOST doit être retiré en production pour utiliser le stockage Firebase en ligne.',
    );
  }
  const clientEmail = env.FIREBASE_CLIENT_EMAIL?.trim() || undefined;
  const privateKey =
    env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n').trim() || undefined;
  if (!emulatorHost && Boolean(clientEmail) !== Boolean(privateKey)) {
    throw new FirebaseConfigurationError(
      'Renseignez ensemble FIREBASE_CLIENT_EMAIL et FIREBASE_PRIVATE_KEY, ou utilisez GOOGLE_APPLICATION_CREDENTIALS.',
    );
  }
  return { projectId, databaseId, emulatorHost, clientEmail, privateKey };
}
