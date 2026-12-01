/**
 * applies the SQL migrations in `drizzle/` at deploy time, before the app
 * starts. drizzle-kit is a dev dependency, so production uses the runtime
 * migrator instead.
 *
 *   pnpm build:migrate && node build-worker/migrate.js
 *
 * Connects as the owner of the tables: MIGRATION_DATABASE_URL, or
 * DATABASE_URL where both are the same. With APP_DB_PASSWORD set, it then
 * lets the role `daily_app` log in with that password; the app and the
 * worker connect as that role, which row-level security applies to.
 * `MIGRATIONS_DIR` overrides the folder (default `./drizzle`).
 */
import { drizzle } from 'drizzle-orm/postgres-js';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
import postgres from 'postgres';

const url = process.env.MIGRATION_DATABASE_URL || process.env.DATABASE_URL;
if (!url) {
	console.error('MIGRATION_DATABASE_URL (or DATABASE_URL) is not set');
	process.exit(1);
}

const client = postgres(url, { max: 1 });
try {
	await migrate(drizzle(client), {
		migrationsFolder: process.env.MIGRATIONS_DIR ?? './drizzle'
	});
	console.log('migrations applied');
	const password = process.env.APP_DB_PASSWORD;
	if (password) {
		// ALTER ROLE takes no parameters; the literal is quoted by doubling single quotes
		await client.unsafe(
			`alter role daily_app with login password '${password.replace(/'/g, "''")}'`
		);
		console.log('daily_app can log in');
	}
} catch (error) {
	console.error('migration failed:', error);
	process.exitCode = 1;
} finally {
	await client.end();
}
