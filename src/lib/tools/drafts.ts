import type { LetterDraft } from './_shared/letters.js';
import { done, refusal } from './betroffenenanfrage/letter.js';
import { notice } from './datenpanne/letter.js';

/** letters the AI drafts from a record, by tool slug */
export const letterDrafts: Partial<Record<string, LetterDraft[]>> = {
	betroffenenanfrage: [done, refusal],
	datenpanne: [notice]
};
