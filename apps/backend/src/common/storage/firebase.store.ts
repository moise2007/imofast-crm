import { AsyncLocalStorage } from 'node:async_hooks';
import {
  applicationDefault,
  cert,
  deleteApp,
  initializeApp,
  type App,
} from 'firebase-admin/app';
import { randomUUID } from 'node:crypto';
import { readFirebaseConfig } from './firebase.config.js';
import {
  getFirestore,
  type Firestore,
  type Transaction,
} from 'firebase-admin/firestore';

// Server only. Service account credentials must never be included in Electron or VITE_*.
// Chunking avoids Firestore's per-document limit while retaining the existing service contracts.
const CHUNK_BYTES = 384 * 1024;
export class FirebaseStore {
  private readonly database: Firestore;
  private readonly app: App;
  private closed = false;
  private readonly context = new AsyncLocalStorage<{
    transaction: Transaction;
    sizes: Map<string, number>;
    reads: Map<string, string | null>;
  }>();
  constructor() {
    const { projectId, databaseId, emulatorHost, clientEmail, privateKey } =
      readFirebaseConfig();
    this.app = initializeApp(
      {
        projectId,
        ...(emulatorHost
          ? {}
          : {
              credential:
                clientEmail && privateKey
                  ? cert({ projectId, clientEmail, privateKey })
                  : applicationDefault(),
            }),
      },
      `imofast-${randomUUID()}`,
    );
    this.database = getFirestore(this.app, databaseId);
  }

  /** A real, read-only round trip; no account or health document is created. */
  async checkConnection(timeoutMs = 10000): Promise<void> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      await Promise.race([
        this.database.getAll(
          this.database.collection('imofast_datasets').doc('connection-check'),
        ),
        new Promise<never>((_, reject) => {
          timer = setTimeout(
            () => reject(new Error('Délai de connexion Firestore dépassé')),
            timeoutMs,
          );
          timer.unref();
        }),
      ]);
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  async close(): Promise<void> {
    if (this.closed) return;
    this.closed = true;
    try {
      await this.database.terminate();
    } finally {
      await deleteApp(this.app);
    }
  }

  async run<T>(action: () => Promise<T>): Promise<T> {
    return this.database.runTransaction((transaction) =>
      this.context.run(
        { transaction, sizes: new Map(), reads: new Map() },
        action,
      ),
    );
  }
  async read(filename: string): Promise<string | null> {
    const context = this.context.getStore();
    if (!context) throw new Error('Transaction Firestore requise');
    if (context.reads.has(filename)) return context.reads.get(filename)!;
    const reference = this.database
      .collection('imofast_datasets')
      .doc(filename);
    const snapshot = await context.transaction.get(reference);
    if (!snapshot.exists) {
      context.sizes.set(filename, 0);
      context.reads.set(filename, null);
      return null;
    }
    if (snapshot.get('version') !== 1)
      throw new Error('Version du stockage Firestore non prise en charge');
    const count: unknown = snapshot.get('chunks');
    if (
      typeof count !== 'number' ||
      !Number.isInteger(count) ||
      count < 1 ||
      count > 400
    )
      throw new Error('Métadonnées Firestore invalides');
    context.sizes.set(filename, count);
    const parts = await context.transaction.getAll(
      ...Array.from({ length: count }, (_, i) =>
        reference.collection('chunks').doc(String(i)),
      ),
    );
    const content = Buffer.concat(
      parts.map((part) => {
        const data: unknown = part.get('data');
        if (typeof data !== 'string')
          throw new Error('Données Firestore incomplètes');
        return Buffer.from(data, 'base64');
      }),
    ).toString('utf8');
    context.reads.set(filename, content);
    return content;
  }
  async commit(writes: Map<string, string>): Promise<void> {
    const context = this.context.getStore();
    if (!context) throw new Error('Transaction Firestore requise');
    // Firestore limits each commit request to 10 MiB; keep headroom for protobuf metadata.
    const encodedBytes = [...writes.values()].reduce(
      (total, content) =>
        total + Math.ceil(Buffer.byteLength(content, 'utf8') / 3) * 4 + 4096,
      0,
    );
    if (encodedBytes > 8 * 1024 * 1024)
      throw new Error(
        'Transaction trop volumineuse pour Firestore (limite de sécurité : 8 Mio).',
      );
    // All reads precede all writes, as required by Firestore transactions.
    for (const filename of writes.keys())
      if (!context.sizes.has(filename)) await this.read(filename);
    for (const [filename, content] of writes) {
      const reference = this.database
        .collection('imofast_datasets')
        .doc(filename);
      const buffer = Buffer.from(content, 'utf8');
      const count = Math.max(1, Math.ceil(buffer.length / CHUNK_BYTES));
      if (count > 400)
        throw new Error(
          'Volume trop important pour cette transaction Firestore',
        );
      context.transaction.set(reference, { version: 1, chunks: count });
      for (let i = 0; i < count; i++)
        context.transaction.set(reference.collection('chunks').doc(String(i)), {
          data: buffer
            .subarray(i * CHUNK_BYTES, (i + 1) * CHUNK_BYTES)
            .toString('base64'),
        });
      for (let i = count; i < (context.sizes.get(filename) ?? 0); i++)
        context.transaction.delete(
          reference.collection('chunks').doc(String(i)),
        );
    }
  }
}
