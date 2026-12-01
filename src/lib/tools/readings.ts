import type { RecordData } from '../records/types.js';
import type { Point, Suggestion } from './_shared/reading.js';
import { isJoint } from './avv-pruefung/definition.js';
import * as avv from './avv-pruefung/contract.js';
import * as kiRegister from './ki-register/reading.js';

/** what a document reading asks and how it reads the answer */
export type Reading = {
	/** goes into the AI call log */
	purpose: string;
	system: string;
	points: Point[];
	suggestionsFrom: (reply: string, document: string) => Suggestion[] | null;
	minChars: number;
	maxChars: number;
	/** whether text can be pasted as well as a file chosen, e.g. from a vendor's web page */
	paste: boolean;
	/** the note written into a checklist point that was taken over */
	noteFor?: (suggestion: Suggestion, locale: string) => string;
	/** whether the reading fits the entry as entered so far; offered always when absent */
	when?: (data: RecordData) => boolean;
};

/** documents the AI reads into a record form, by tool slug */
export const documentReadings: Partial<Record<string, Reading>> = {
	'avv-pruefung': {
		purpose: 'avv-contract',
		system: avv.SYSTEM,
		points: avv.POINTS,
		suggestionsFrom: avv.suggestionsFrom,
		minChars: 200,
		maxChars: avv.MAX_CONTRACT_CHARS,
		paste: false,
		noteFor: avv.noteFor,
		// the contract reading asks for Art. 28 clauses, which an Art. 26 arrangement has none of
		when: (data) => !isJoint(data)
	},
	'ki-register': {
		purpose: 'ai-system-description',
		system: kiRegister.SYSTEM,
		points: kiRegister.POINTS,
		suggestionsFrom: kiRegister.suggestionsFrom,
		minChars: 80,
		maxChars: 60_000,
		paste: true
	}
};
