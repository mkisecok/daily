import type { LetterDraft } from './_shared/letters.js';
import { summary } from './auditbericht/drafts.js';
import { done, refusal } from './betroffenenanfrage/letter.js';
import { consequences, notice } from './datenpanne/letter.js';
import { dsfaDrafts } from './dsfa/drafts.js';
import { findingDrafts } from './feststellungen/drafts.js';
import { recommendation } from './vorgang/drafts.js';

/** letters and field texts the AI drafts from a record, by tool slug */
export const letterDrafts: Partial<Record<string, LetterDraft[]>> = {
	auditbericht: [summary],
	betroffenenanfrage: [done, refusal],
	datenpanne: [consequences, notice],
	dsfa: dsfaDrafts,
	feststellungen: findingDrafts,
	vorgang: [recommendation]
};
