/**
 * the one way Daily talks to an AI model. Free of `$app` imports so the
 * feed worker can use it as well as the app.
 *
 * Rules it enforces, so no caller has to remember them:
 * - text of an organisation only goes out when an owner switched AI on for it,
 *   and always pseudonymised; the reply comes back with the real values;
 * - public text (news items, legal provisions) needs no organisation;
 * - every call is logged with counts only, never with its text.
 */
import { eq, sql } from 'drizzle-orm';
import { ask } from '#lib/tools/guardrail-test/endpoint.js';
import { buildRun, detect } from '#lib/tools/pseudonymisierer/detect.js';
import { restoreFrom } from '#lib/tools/pseudonymisierer/restore.js';
import { DEFAULT_OFF, RULE_KEYS } from '#lib/tools/pseudonymisierer/rules.js';
import type { Database } from '../db/client.js';
import { asTenant } from '../db/tenant.js';
import { aiCalls, organisations } from '../db/schema.js';

export type AiConfig = {
	/** chat completions URL of an OpenAI-compatible API */
	url: string;
	model: string;
	/** bearer token; empty for a gateway without one */
	key: string;
};

/** the model endpoint from the environment, or null while AI is not set up */
export function aiConfig(env: {
	AI_URL?: string;
	AI_MODEL?: string;
	AI_KEY?: string;
}): AiConfig | null {
	const url = env.AI_URL?.trim();
	const model = env.AI_MODEL?.trim();
	if (!url || !model) return null;
	return { url, model, key: env.AI_KEY?.trim() ?? '' };
}

export type AiRequest = {
	/** what the call is for, e.g. `feed-summary`; goes into the log */
	purpose: string;
	system: string;
	input: string;
	/** set for text of an organisation: checks its switch and pseudonymises */
	organisationId?: string;
	userId?: string;
};

export type AiResult = {
	text: string;
	/** distinct values that were replaced before sending */
	pseudonymised: number;
	/** placeholders in the reply that are not ours: invented or mangled by the model */
	leftover: string[];
};

/** the organisation has not switched AI on, or AI is not set up */
export class AiUnavailableError extends Error {}

const TIMEOUT_MS = 60_000;

const PLACEHOLDER_NOTE =
	'Some values are replaced by placeholders such as «NAME_1». Keep every placeholder exactly as written.';

const ACTIVE_RULES = new Set(RULE_KEYS.filter((key) => !DEFAULT_OFF.has(key)));

/** the text with personal data replaced, using the Pseudonymisierer's default rules */
export function pseudonymise(text: string) {
	return buildRun(text, detect(text, ACTIVE_RULES, new Map(), new Set()));
}

export async function aiEnabledFor(db: Database, organisationId: string): Promise<boolean> {
	const [org] = await db
		.select({ aiEnabled: organisations.aiEnabled })
		.from(organisations)
		.where(eq(organisations.id, organisationId));
	return org?.aiEnabled ?? false;
}

export async function complete(
	deps: { db: Database; config: AiConfig | null; fetchFn?: typeof fetch },
	request: AiRequest
): Promise<AiResult> {
	const { db, config } = deps;
	if (!config) throw new AiUnavailableError('AI is not set up');
	if (request.organisationId && !(await aiEnabledFor(db, request.organisationId))) {
		throw new AiUnavailableError('AI is switched off for this organisation');
	}

	const run = request.organisationId ? pseudonymise(request.input) : null;
	const outgoing = run?.text ?? request.input;
	const system = run ? `${request.system}\n\n${PLACEHOLDER_NOTE}` : request.system;
	const fetchFn = deps.fetchFn ?? fetch;
	const timed: typeof fetch = (input, init) =>
		fetchFn(input, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) });

	// the log row of a call on public text belongs to no organisation
	const tenants = request.organisationId ? [request.organisationId] : [];
	const log = {
		organisationId: request.organisationId ?? null,
		userId: request.userId ?? null,
		purpose: request.purpose,
		model: config.model,
		inputChars: outgoing.length,
		pseudonymised: run?.findings.length ?? 0
	};

	let reply: string;
	try {
		reply = await ask({ ...config, system }, outgoing, timed);
	} catch (error) {
		const reason =
			error instanceof Error && error.name === 'TimeoutError'
				? 'timeout'
				: error instanceof Error
					? error.message.slice(0, 80)
					: 'error';
		await asTenant(db, tenants, (tx) =>
			tx.insert(aiCalls).values({ ...log, ok: false, error: reason })
		);
		throw error;
	}

	const restored = run ? restoreFrom(reply, run.mapping) : null;
	const text = restored?.text ?? reply;
	const leftover = restored?.leftover ?? [];
	await asTenant(db, tenants, (tx) =>
		tx
			.insert(aiCalls)
			.values({ ...log, outputChars: reply.length, leftover: leftover.length, ok: true })
	);
	return { text, pseudonymised: log.pseudonymised, leftover };
}

export const AI_LOG_DAYS = 90;

/** deletes log rows older than {@link AI_LOG_DAYS}; returns how many */
export async function purgeAiCalls(db: Database, now = new Date()): Promise<number> {
	const cutoff = new Date(now.getTime() - AI_LOG_DAYS * 24 * 60 * 60 * 1000);
	// across all organisations, so through the owner's function (drizzle/0008_tenant_isolation.sql)
	const [row] = await db.execute<{ deleted: number }>(
		sql`select purge_ai_calls(${cutoff.toISOString()}::timestamptz) as deleted`
	);
	return row?.deleted ?? 0;
}
