import type { RecordData } from '../records/types.js';
import type { Point, Suggestion } from './_shared/reading.js';
import { isJoint } from './avv-pruefung/definition.js';
import * as avv from './avv-pruefung/contract.js';
import * as kiRegister from './ki-register/reading.js';
import * as evidence from './pruefkatalog/evidence.js';

/** what a document reading asks and how it reads the answer */
export type Reading = {
	/** goes into the AI call log */
	purpose: string;
	system: string;
	/**
	 * the questions; with `variantOf`, those of the variant the entry chose,
	 * such as a checklist template, and null for an unknown one
	 */
	pointsFor: (variant?: string) => Point[] | null;
	/** the part of the entry the questions depend on */
	variantOf?: (data: RecordData) => string | undefined;
	suggestionsFrom: (reply: string, document: string, points: Point[]) => Suggestion[] | null;
	minChars: number;
	maxChars: number;
	/** whether text can be pasted as well as a file chosen, e.g. from a vendor's web page */
	paste: boolean;
	/** the note written into a checklist point that was taken over; `source` names the document */
	noteFor?: (suggestion: Suggestion, locale: string, source?: string) => string;
	/** a text field the document's name is added to when suggestions are taken over */
	evidenceField?: string;
	/** whether the reading fits the entry as entered so far; offered always when absent */
	when?: (data: RecordData) => boolean;
};

const template = (data: RecordData) =>
	typeof data.vorlage === 'string' && data.vorlage !== '' ? data.vorlage : undefined;

/** documents the AI reads into a record form, by tool slug */
export const documentReadings: Partial<Record<string, Reading>> = {
	'avv-pruefung': {
		purpose: 'avv-contract',
		system: avv.SYSTEM,
		pointsFor: () => avv.POINTS,
		suggestionsFrom: (reply, document) => avv.suggestionsFrom(reply, document),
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
		pointsFor: () => kiRegister.POINTS,
		suggestionsFrom: (reply, document) => kiRegister.suggestionsFrom(reply, document),
		minChars: 80,
		maxChars: 60_000,
		paste: true
	},
	pruefkatalog: {
		purpose: 'audit-evidence',
		system: evidence.SYSTEM,
		pointsFor: evidence.pointsFor,
		variantOf: template,
		suggestionsFrom: evidence.suggestionsFrom,
		minChars: 200,
		maxChars: evidence.MAX_EVIDENCE_CHARS,
		paste: true,
		noteFor: evidence.noteFor,
		evidenceField: 'nachweise',
		// the questions come from the template, so there is nothing to ask before one is chosen
		when: (data) => evidence.pointsFor(template(data)) !== null
	}
};
