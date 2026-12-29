import { migrate, type Connection } from './migrations';
import { repositories } from './repositories';

export function createDatabaseService(open: () => Connection) {
  async function initialize() {
    const db = open();
    try {
      await migrate(db);
      return repositories(db.execute);
    } catch (error) {
      db.close();
      throw error;
    }
  }
  let pending: ReturnType<typeof initialize> | undefined;
  return function getDatabase() {
    // Share startup across callers, but allow a fresh connection after failure.
    pending ??= initialize().catch(error => {
      pending = undefined;
      throw error;
    });
    return pending;
  };
}
