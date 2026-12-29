import type { RecordData } from '../records/types.js';
import { partsOf, readLocally, type LocalReading } from './_shared/local-reading.js';
import type { Point, Suggestion } from './_shared/reading.js';
import { isJoint } from './avv-pruefung/definition.js';
import * as authority from './aufsichtsanfrage/reading.js';
import * as avv from './avv-pruefung/contract.js';
import * as request from './betroffenenanfrage/reading.js';
import * as breach from './datenpanne/reading.js';
import * as kiRegister from './ki-register/reading.js';
import * as evidence from './pruefkatalog/evidence.js';
import * as annex from './tom-pruefung/annex.js';
import * as dsfa from './dsfa/reading.js';
import { reading as kiVendor } from './ki-einfuehrung/reading.js';
import { reading as softwareVendor } from './software-einfuehrung/reading.js';
import { reading as screening } from './dsfa-schwellwert/reading.js';
import { reading as riskClassification } from './risikoklassifizierung/reading.js';
import * as tomKatalog from './tom-katalog/reading.js';
import * as vvt from './vvt/reading.js';

/** what a document reading asks and how it reads the answer */
export type Reading = {
	/** goes into the AI call log */
	purpose: string;
	system: string;
	/**
	 * the questions; with `variantsOf`, those of one variant, such as a
	 * checklist template or a section of a long checklist, and null for an
	 * unknown one
	 */
	pointsFor: (variant?: string) => Point[] | null;
	/**
	 * the variants a document is read against, one call each, so a long
	 * checklist is asked in parts; one call without a variant when absent
	 */
	variantsOf?: (data: RecordData) => string[];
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
	/** leaves out answers to points the entry's scope hides, instead of filling them unseen */
	onlyShown?: boolean;
	/** set where the model on the user's own computer reads well enough to be offered */
	local?: LocalReading;
};

const template = (data: RecordData) =>
	typeof data.vorlage === 'string' && data.vorlage !== '' ? data.vorlage : undefined;

/** a short text read as a whole by the model on the user's computer */
const locally = (tool: {
	LOCAL_INTRO: string;
	POINTS: Point[];
	check: (suggestions: Suggestion[], document: string) => Suggestion[];
}): LocalReading => ({
	read: (text, options) =>
		readLocally({ intro: tool.LOCAL_INTRO, check: tool.check }, tool.POINTS, text, options)
});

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
		variantsOf: (data) => {
			const chosen = template(data);
			return chosen ? [chosen] : [];
		},
		suggestionsFrom: evidence.suggestionsFrom,
		minChars: 200,
		maxChars: evidence.MAX_EVIDENCE_CHARS,
		paste: true,
		noteFor: evidence.noteFor,
		evidenceField: 'nachweise',
		// the questions come from the template, so there is nothing to ask before one is chosen
		when: (data) => evidence.pointsFor(template(data)) !== null
	},
	'tom-pruefung': {
		purpose: 'tom-annex',
		system: annex.SYSTEM,
		pointsFor: annex.pointsFor,
		variantsOf: () => annex.PARTS,
		suggestionsFrom: annex.suggestionsFrom,
		minChars: 200,
		maxChars: annex.MAX_ANNEX_CHARS,
		paste: true,
		noteFor: annex.noteFor
	},
	dsfa: {
		purpose: 'dsfa-document',
		system: dsfa.SYSTEM,
		pointsFor: dsfa.pointsFor,
		variantsOf: () => dsfa.PART_IDS,
		suggestionsFrom: dsfa.suggestionsFrom,
		minChars: 300,
		maxChars: dsfa.MAX_DSFA_CHARS,
		paste: true
	},
	'dsfa-schwellwert': screening,
	risikoklassifizierung: riskClassification,
	'ki-einfuehrung': kiVendor,
	'software-einfuehrung': softwareVendor,
	'tom-katalog': {
		purpose: 'tom-document',
		system: tomKatalog.SYSTEM,
		pointsFor: () => tomKatalog.POINTS,
		suggestionsFrom: tomKatalog.suggestionsFrom,
		minChars: 80,
		maxChars: tomKatalog.MAX_TOM_CHARS,
		paste: true,
		local: { partsOf, read: tomKatalog.readLocally }
	},
	betroffenenanfrage: {
		purpose: 'subject-request',
		system: request.SYSTEM,
		pointsFor: () => request.POINTS,
		suggestionsFrom: request.suggestionsFrom,
		minChars: 25,
		maxChars: request.MAX_REQUEST_CHARS,
		paste: true,
		local: locally(request)
	},
	aufsichtsanfrage: {
		purpose: 'authority-letter',
		system: authority.SYSTEM,
		pointsFor: () => authority.POINTS,
		suggestionsFrom: authority.suggestionsFrom,
		minChars: 80,
		maxChars: authority.MAX_LETTER_CHARS,
		paste: true,
		local: locally(authority)
	},
	datenpanne: {
		purpose: 'breach-report',
		system: breach.SYSTEM,
		pointsFor: () => breach.POINTS,
		suggestionsFrom: breach.suggestionsFrom,
		minChars: 60,
		maxChars: breach.MAX_REPORT_CHARS,
		paste: true,
		local: locally(breach)
	},
	vvt: {
		purpose: 'vvt-description',
		system: vvt.SYSTEM,
		pointsFor: () => vvt.POINTS,
		suggestionsFrom: vvt.suggestionsFrom,
		minChars: 80,
		maxChars: vvt.MAX_DESCRIPTION_CHARS,
		paste: true,
		local: locally(vvt)
	}
};
