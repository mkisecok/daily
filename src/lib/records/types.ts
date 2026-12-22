import type {
	Answers,
	LegalBasis,
	Localized,
	QuestionnaireResult,
	ToolManifest,
	VerdictLevel
} from '../tools/types.js';

/* ---------- definitions (what a tool's records look like) ---------- */

export type Option = {
	value: string;
	label: Localized;
	/** no longer offered; kept so that entries which chose it still show it */
	retired?: boolean;
};

type FieldBase = {
	id: string;
	label: Localized;
	help?: Localized;
	cite?: LegalBasis;
	required?: boolean;
	/** shown as a column in the record list */
	listColumn?: boolean;
	/** a companion shown inside another field's row, e.g. the note of a checklist point */
	partOf?: string;
	/** whether the field applies to the record as entered so far; when not, it is hidden */
	when?: (data: RecordData) => boolean;
	/** a heading above the field that opens a group of fields, e.g. a numbered sub-area */
	heading?: Localized;
	/** the label and heading open with a reference number, e.g. `101.1`, shown bold */
	numbered?: boolean;
};

export type FieldDef = FieldBase &
	/**
	 * `suggest` offers, while typing, the values already written in these
	 * fields of live entries, such as a department named in the VVT and the
	 * AI system register; spellings that differ only in case and spaces show once
	 */
	(
		| { type: 'text'; suggest?: { tool: string; field: string }[] }
		| { type: 'textarea' }
		| { type: 'select'; options: Option[] }
		| { type: 'multiselect'; options: Option[] }
		| { type: 'date' | 'datetime' }
		/** `integer` for counts and periods: fractions are rejected */
		| { type: 'number'; unit?: Localized; min?: number; integer?: boolean }
		| { type: 'boolean' }
		/**
		 * a checklist point: "ja", "nein", with `na` also "entfaellt" and with
		 * `partial` also "teilweise". Stored true/false from before the type
		 * existed still read as ja/nein. `opens` names a tool that settles the
		 * point, offered as a link. `labelFrom` names a text field whose value
		 * is the point's wording once filled, for questions the user writes;
		 * `noteLabel` replaces "Notiz" as the name of the note.
		 */
		| {
				type: 'check';
				na?: boolean;
				partial?: boolean;
				opens?: string;
				labelFrom?: string;
				noteLabel?: Localized;
		  }
		/** a frozen snapshot of a questionnaire result, e.g. the risk classification */
		| { type: 'assessment'; tool: string }
		/** the id of a record of another register or workflow tool, e.g. the audit of a finding */
		| { type: 'reference'; tool: string }
	);

export type FieldSection = {
	id: string;
	title: Localized;
	intro?: Localized;
	fields: FieldDef[];
	/** whether the section applies to the record as entered so far; when not, the form folds it */
	when?: (data: RecordData) => boolean;
	/** short fields side by side in two columns; long ones keep the full width */
	columns?: 2;
};

export type StateDef = { id: string; label: Localized; terminal?: boolean };

export type TransitionDef = {
	from: string;
	to: string;
	label: Localized;
	/** fields that must be filled before the transition is allowed */
	requires?: string[];
	/** further condition on the values; returns why the step is blocked, or null */
	check?: (record: RecordView) => Localized | null;
	/** whether the step exists for this record at all, e.g. only for a move; offered always when absent */
	when?: (record: RecordView) => boolean;
};

export type WorkflowDef = {
	states: StateDef[];
	initialState: string;
	transitions: TransitionDef[];
};

export type RecordToolDefinition = {
	slug: string;
	version: number;
	intro: Localized;
	sources: LegalBasis[];
	/** field whose value is the record's title in lists and history */
	titleField: string;
	sections: FieldSection[];
	/** present for workflow tools; registers have no states */
	workflow?: WorkflowDef;
	/**
	 * reference fields whose target is shown in full on the record page,
	 * together with the records that point to it, e.g. a report embedding
	 * its audit and the audit's findings.
	 */
	composes?: string[];
	/**
	 * tools whose new entries can be started from an entry of this one,
	 * already pointing to it, e.g. the checklist and findings of an audit.
	 * Each must have a reference field to this tool.
	 */
	follows?: string[];
	/** a text field a new entry gets the next running number in, e.g. "2026-11-007" */
	numbering?: string;
	/** a filled-in fictional entry the new form can start from ("Beispiel laden") */
	example?: RecordData;
};

/* ---------- values ---------- */

export type AssessmentSnapshot = {
	tool: string;
	catalogVersion: number;
	verdict: VerdictLevel;
	/** the questionnaire's machine-readable outcome, when it names one */
	outcome?: string;
	headline: Localized;
	/** ISO timestamp of the assessment */
	at: string;
	/** the answers the verdict rests on; absent on results attached before they were kept */
	answers?: Answers;
};

/**
 * stored field values. Dates are `YYYY-MM-DD`, datetimes ISO 8601 in UTC,
 * empty fields `null`.
 */
export type FieldValue = string | number | boolean | string[] | AssessmentSnapshot | null;
export type RecordData = Record<string, FieldValue>;

export type StoredRecord = {
	id: string;
	toolSlug: string;
	definitionVersion: number;
	state: string | null;
	title: string;
	data: RecordData;
	/** increments on every write; updates must name the version they edited */
	version: number;
	createdAt: string;
	updatedAt: string;
	archivedAt: string | null;
	/** saved before its required fields were filled; a normal save completes it */
	draft?: boolean;
};

export type FieldChanges = Record<string, [FieldValue | undefined, FieldValue | undefined]>;

export type RecordEvent = {
	id: string;
	recordId: string;
	kind:
		| 'created'
		| 'updated'
		| 'transition'
		| 'assessment'
		| 'archived'
		| 'restored'
		/** an evidence file was filed or removed; `changes.datei` holds its name */
		| 'file_added'
		| 'file_removed';
	changes: FieldChanges | null;
	fromState: string | null;
	toState: string | null;
	at: string;
	/** display name of the author in the full app; absent in the browser store */
	author?: string | null;
};

export type DeadlineSpec = {
	/** stable per record, e.g. `meldung-aufsicht` */
	kind: string;
	label: Localized;
	dueAt: string;
	/** legal basis shown next to the deadline */
	cite?: LegalBasis;
};

export type Deadline = DeadlineSpec & {
	recordId: string;
	toolSlug: string;
	recordTitle: string;
};

/* ---------- tool modules ---------- */

export type RecordView = Pick<StoredRecord, 'data' | 'state'>;

export type RecordEngine = {
	deadlines?: (record: RecordView) => DeadlineSpec[];
	assess?: (record: RecordView) => QuestionnaireResult | null;
	/** values an attached questionnaire result sets, e.g. the risk class */
	fromAssessment?: (field: string, result: QuestionnaireResult, record: RecordView) => RecordData;
};

export type RecordTool = {
	manifest: ToolManifest;
	definition: RecordToolDefinition;
	engine: RecordEngine;
};
