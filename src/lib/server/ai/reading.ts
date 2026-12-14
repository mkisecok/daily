import { questionsFor, type Suggestion } from '#lib/tools/_shared/reading.js';
import type { Reading } from '#lib/tools/readings.js';
import type { Database } from '../db/client.js';
import { complete, type AiConfig } from './gateway.js';

export type ReadingResult =
	| { ok: true; suggestions: Suggestion[]; pseudonymised: number }
	| { ok: false; error: 'too-long' | 'empty' | 'unreadable' | 'no-questions' };

/**
 * asks the model about a document for a record form. The text goes through
 * the gateway, so it is pseudonymised and needs the organisation's switch;
 * quotes are checked against the text as given. `variant` picks the
 * questions where they depend on the entry, such as a checklist template.
 */
export async function readDocument(
	deps: { db: Database; config: AiConfig | null; fetchFn?: typeof fetch },
	scope: { organisationId: string; userId: string },
	reading: Reading,
	document: string,
	variant?: string
): Promise<ReadingResult> {
	const points = reading.pointsFor(variant);
	if (!points || points.length === 0) return { ok: false, error: 'no-questions' };
	const text = document.trim();
	if (text.length < reading.minChars) return { ok: false, error: 'empty' };
	if (text.length > reading.maxChars) return { ok: false, error: 'too-long' };
	const result = await complete(deps, {
		purpose: reading.purpose,
		system: reading.system,
		input: `Questions:\n${questionsFor(points)}\n\nDocument:\n${text}`,
		...scope
	});
	const suggestions = reading.suggestionsFrom(result.text, text, points);
	if (!suggestions) return { ok: false, error: 'unreadable' };
	return { ok: true, suggestions, pseudonymised: result.pseudonymised };
}
