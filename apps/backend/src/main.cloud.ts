// Set the driver before importing AppModule and its .env configuration.
process.env.STORAGE_DRIVER = 'firestore';
await import('./main.js');
export {};
