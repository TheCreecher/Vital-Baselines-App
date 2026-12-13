import { migrateStorage } from './db';

/**
 * Imported first by the root layout, before any store module, so the schema upgrade runs before a
 * store reads its row. Nothing here may import a store. The preparing step rehydrates every store
 * after the upgrade as well, so a store that loaded earlier by another route still ends up current.
 */
export const boot = { migratedThisBoot: migrateStorage() };
