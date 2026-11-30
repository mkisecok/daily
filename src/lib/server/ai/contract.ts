import {
	MAX_CONTRACT_CHARS,
	SYSTEM,
	questions,
	suggestionsFrom,
	type Suggestion
} from '#lib/tools/avv-pruefung/contract.js';
import type { Database } from '../db/client.js';
import { complete, type AiConfig } from './gateway.js';

export type ContractResult =
	| { ok: true; suggestions: Suggestion[]; pseudonymised: number }
	| { ok: false; error: 'too-long' | 'empty' | 'unreadable' };

/**
 * asks the model about a processor contract for the AVV check. The text goes
 * through the gateway, so it is pseudonymised and needs the organisation's
 * switch; quotes are checked against the text as uploaded.
 */
export async function readContract(
	deps: { db: Database; config: AiConfig | null; fetchFn?: typeof fetch },
	scope: { organisationId: string; userId: string },
	contract: string
): Promise<ContractResult> {
	const text = contract.trim();
	if (text.length < 200) return { ok: false, error: 'empty' };
	if (text.length > MAX_CONTRACT_CHARS) return { ok: false, error: 'too-long' };
	const result = await complete(deps, {
		purpose: 'avv-contract',
		system: SYSTEM,
		input: `Questions:\n${questions()}\n\nContract:\n${text}`,
		...scope
	});
	const suggestions = suggestionsFrom(result.text, text);
	if (!suggestions) return { ok: false, error: 'unreadable' };
	return { ok: true, suggestions, pseudonymised: result.pseudonymised };
}
