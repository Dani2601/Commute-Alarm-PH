// Run the app's SQL against real SQLite without loading a mobile native module.
function connection(db, onClose = () => {}) {
  const execute = async (sql, params = []) => ({
    rows: db.prepare(sql).all(...params),
  });
  return {
    execute,
    close: () => {
      db.close();
      onClose();
    },
    transaction: async work => {
      db.exec('BEGIN');
      try {
        await work(execute);
        db.exec('COMMIT');
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    },
  };
}
module.exports = { connection };
