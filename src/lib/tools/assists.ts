import type { Component } from 'svelte';
import type { Details } from '../organisation/slots.js';
import type { RecordData, RecordToolDefinition } from '../records/types.js';
import type { FormValues } from '../records/ui/inputs.js';
import DocumentAssist from './_shared/DocumentAssist.svelte';
import DraftAssist from './_shared/DraftAssist.svelte';

export type AssistProps = {
	definition: RecordToolDefinition;
	/** sets form fields as if typed; nothing is saved */
	apply: (patch: FormValues) => void;
	/** the form's input as record data */
	data: RecordData;
	/** the organisation's details, such as the DPO's contact */
	details: Details;
};

/**
 * the AI helpers above a record form, by tool slug, in their order on the
 * page. Shown only when the deployment has a model and the active
 * organisation switched AI on.
 */
export const recordAssists: Partial<Record<string, Component<AssistProps>[]>> = {
	'avv-pruefung': [DocumentAssist],
	betroffenenanfrage: [DraftAssist],
	datenpanne: [DraftAssist],
	dsfa: [DocumentAssist, DraftAssist],
	feststellungen: [DraftAssist],
	'ki-register': [DocumentAssist],
	pruefkatalog: [DocumentAssist],
	'tom-pruefung': [DocumentAssist]
};
