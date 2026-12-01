-- Tenant isolation in the database itself (Art. 32 DSGVO, SDM "Trennen").
-- The app already filters every query by organisation; these policies are
-- the second wall: a query that forgets the filter still sees only the
-- organisations named for its transaction, and none when none is named.
--
-- The app and the worker connect as `daily_app`: it reads and writes rows
-- but owns no table and cannot bypass the policies. The owner role runs
-- migrations only and bypasses them, as owners do; the app refuses to start
-- as the owner (src/lib/server/db/tenant.ts). scripts/migrate.ts gives
-- `daily_app` its password.

DO $$
BEGIN
	IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'daily_app') THEN
		CREATE ROLE daily_app NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;
	END IF;
END
$$;--> statement-breakpoint

GRANT USAGE ON SCHEMA public TO daily_app;--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO daily_app;--> statement-breakpoint
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO daily_app;--> statement-breakpoint
-- tables of later migrations, created by the owner, are granted the same way
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO daily_app;--> statement-breakpoint
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT USAGE, SELECT ON SEQUENCES TO daily_app;--> statement-breakpoint

-- the organisations the current transaction may see, set by the app with
-- set_config('app.organisations', '<id>,<id>', true); empty when unset
CREATE OR REPLACE FUNCTION app_organisations() RETURNS uuid[]
	LANGUAGE sql STABLE
	AS $$ SELECT coalesce(string_to_array(nullif(current_setting('app.organisations', true), ''), ',')::uuid[], '{}') $$;--> statement-breakpoint

ALTER TABLE records ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY tenant ON records
	USING (organisation_id = ANY (app_organisations()))
	WITH CHECK (organisation_id = ANY (app_organisations()));--> statement-breakpoint

-- history has no organisation of its own: it belongs to a record the transaction can see
ALTER TABLE record_events ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY tenant ON record_events
	USING (EXISTS (SELECT 1 FROM records r WHERE r.id = record_events.record_id))
	WITH CHECK (EXISTS (SELECT 1 FROM records r WHERE r.id = record_events.record_id));--> statement-breakpoint

ALTER TABLE deadlines ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY tenant ON deadlines
	USING (organisation_id = ANY (app_organisations()))
	WITH CHECK (organisation_id = ANY (app_organisations()));--> statement-breakpoint

ALTER TABLE tool_runs ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY tenant ON tool_runs
	USING (organisation_id = ANY (app_organisations()))
	WITH CHECK (organisation_id = ANY (app_organisations()));--> statement-breakpoint

-- AI calls on public text (news summaries) belong to no organisation
ALTER TABLE ai_calls ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY tenant ON ai_calls
	USING (organisation_id IS NULL OR organisation_id = ANY (app_organisations()))
	WITH CHECK (organisation_id IS NULL OR organisation_id = ANY (app_organisations()));--> statement-breakpoint

-- The two tasks that must look across organisations run as the owner, through
-- functions that do one thing and return no content.

-- which of these record ids exist anywhere: a restored backup never reuses an
-- id another organisation holds, and learns nothing else about it
CREATE OR REPLACE FUNCTION taken_record_ids(ids uuid[]) RETURNS SETOF uuid
	LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
	AS $$ SELECT id FROM records WHERE id = ANY (ids) $$;--> statement-breakpoint
REVOKE ALL ON FUNCTION taken_record_ids(uuid[]) FROM PUBLIC;--> statement-breakpoint
GRANT EXECUTE ON FUNCTION taken_record_ids(uuid[]) TO daily_app;--> statement-breakpoint

-- the nightly purge of the AI call log across all organisations; returns the count
CREATE OR REPLACE FUNCTION purge_ai_calls(cutoff timestamptz) RETURNS integer
	LANGUAGE sql VOLATILE SECURITY DEFINER SET search_path = public
	AS $$ WITH gone AS (DELETE FROM ai_calls WHERE created_at < cutoff RETURNING 1) SELECT count(*)::integer FROM gone $$;--> statement-breakpoint
REVOKE ALL ON FUNCTION purge_ai_calls(timestamptz) FROM PUBLIC;--> statement-breakpoint
GRANT EXECUTE ON FUNCTION purge_ai_calls(timestamptz) TO daily_app;
