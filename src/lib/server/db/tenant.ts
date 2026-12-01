import { sql } from 'drizzle-orm';
import type { Database } from './client.js';

export type Tx = Parameters<Parameters<Database['transaction']>[0]>[0];

/**
 * runs `work` in a transaction that may see the rows of these organisations
 * only. Row-level security in Postgres (drizzle/0008_tenant_isolation.sql)
 * enforces it, so a query that forgets its organisation filter still cannot
 * reach another client's data. With no organisation it sees none.
 */
export async function asTenant<T>(
	db: Database,
	organisationIds: readonly string[],
	work: (tx: Tx) => Promise<T>
): Promise<T> {
	return db.transaction(async (tx) => {
		await enterTenants(tx, organisationIds);
		return work(tx);
	});
}

/** lets the rest of an open transaction see these organisations' rows, and only these */
export async function enterTenants(tx: Tx, organisationIds: readonly string[]): Promise<void> {
	await tx.execute(sql`select set_config('app.organisations', ${organisationIds.join(',')}, true)`);
}

/**
 * why the connected role could read past the policies, or null when it
 * cannot: a superuser, a role allowed to bypass row-level security, or the
 * owner of the tables. The app and the worker refuse to start then.
 */
export async function roleBypassesTenants(db: Database): Promise<string | null> {
	const [row] = await db.execute<{
		role: string;
		superuser: boolean;
		bypass: boolean;
		owner: boolean;
	}>(sql`
		select current_user as role,
			r.rolsuper as superuser,
			r.rolbypassrls as bypass,
			pg_has_role(current_user, t.tableowner, 'MEMBER') as owner
		from pg_roles r, pg_tables t
		where r.rolname = current_user and t.schemaname = 'public' and t.tablename = 'records'
	`);
	if (!row) return 'the table records does not exist; run the migrations first';
	if (row.superuser) return `role ${row.role} is a superuser`;
	if (row.bypass) return `role ${row.role} bypasses row-level security`;
	if (row.owner) return `role ${row.role} owns the tables`;
	return null;
}
