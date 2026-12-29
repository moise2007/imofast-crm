import { FirebaseConfigurationError } from './common/storage/firebase.config.js';
import { FirebaseStore } from './common/storage/firebase.store.js';

let storage: FirebaseStore | undefined;
try {
  storage = new FirebaseStore();
  await storage.checkConnection();
  console.log('Connexion Firestore vérifiée. Aucun document créé ou modifié.');
} catch (error) {
  console.error(
    error instanceof FirebaseConfigurationError
      ? error.message
      : 'Connexion Firestore non établie. Vérifiez les variables FIREBASE_*, les identifiants serveur et l’accès à la base.',
  );
  process.exitCode = 1;
} finally {
  try {
    await storage?.close();
  } catch {
    console.error('Impossible de fermer correctement la connexion Firebase.');
    process.exitCode = 1;
  }
}
