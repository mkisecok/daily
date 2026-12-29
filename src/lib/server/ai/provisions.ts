import { LOCATE_SYSTEM, passagesFor } from '#lib/normen/ask.js';
import type { Database } from '../db/client.js';
import { searchIndex, type SearchEntry } from '../normen.js';
import { complete, type AiConfig } from './gateway.js';

const index: Partial<Record<'de' | 'en', SearchEntry[]>> = {};

/**
 * the provisions an answer to the question may rest on: the model names
 * them, and their text comes from Daily. The question is pseudonymised like
 * any organisation text.
 */
export async function findProvisions(
	deps: { db: Database; config: AiConfig | null; fetchFn?: typeof fetch },
	request: { question: string; locale: 'de' | 'en'; organisationId: string; userId: string }
): Promise<SearchEntry[]> {
	const { question, locale, organisationId, userId } = request;
	const named = await complete(deps, {
		purpose: 'norm-search',
		system: LOCATE_SYSTEM,
		input: question,
		organisationId,
		userId
	});
	return passagesFor((index[locale] ??= searchIndex(locale)), question, named.text);
}
