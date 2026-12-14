import { readdirSync, readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

export function localDatabase() {
  const db = new DatabaseSync(':memory:');
  const dir = new URL('../drizzle/',import.meta.url);
  for (const file of readdirSync(dir).filter(name => name.endsWith('.sql')).sort()) {
    db.exec(readFileSync(new URL(file,dir),'utf8'));
  }
  return {
    prepare(sql) {
      const stmt = db.prepare(sql);
      const bind = (...values) => ({
        first:async () => stmt.get(...values) ?? null,
        all:async () => ({results:stmt.all(...values)}),
        run:() => ({meta:stmt.run(...values)}),
      });
      return {...bind(),bind};
    },
    async batch(statements) {
      db.exec('BEGIN');
      try {
        const result = statements.map(statement => statement.run());
        db.exec('COMMIT');
        return result;
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    },
  };
}
