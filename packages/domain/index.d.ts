export { StorageService as DomainStorage } from 'backend/dist/common/storage/storage.service.js';
export type { StorageOptions } from 'backend/dist/common/storage/storage.service.js';
export { DomainRouter, validateBody } from 'backend/dist/shared/domain/router.js';
export { runOperation, currentOperation, observeWrite, stable } from 'backend/dist/shared/domain/operation.js';
export type { DomainCommand } from 'backend/dist/shared/domain/operation.js';
export { hashAccessCode, verifyAccessCode } from 'backend/dist/shared/utils/index.js';

export { LegacyProspectsService } from 'backend/dist/modules/prospects/legacy-prospects.service.js';
