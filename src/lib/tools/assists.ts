import type { Component } from 'svelte';
import type { Details } from '../organisation/slots.js';
import type { RecordData, RecordToolDefinition } from '../records/types.js';
import type { FormValues } from '../records/ui/inputs.js';
import DocumentAssist from './_shared/DocumentAssist.svelte';
import DraftAssist from './_shared/DraftAssist.svelte';
import { documentReadings } from './readings.js';

export type AssistProps = {
	definition: RecordToolDefinition;
	/** sets form fields as if typed; nothing is saved */
	apply: (patch: FormValues) => void;
	/** the form's input as record data */
	data: RecordData;
	/** the organisation's details, such as the DPO's contact */
	details: Details;
	/** the model on the user's own computer answers, not one on the server */
	local: boolean;
};

/**
 * the AI helpers above a record form, by tool slug, in their order on the
 * page. Shown only when the deployment has a model and the active
 * organisation switched AI on.
 */
export const recordAssists: Partial<Record<string, Component<AssistProps>[]>> = {
	auditbericht: [DraftAssist],
	'avv-pruefung': [DocumentAssist],
	aufsichtsanfrage: [DocumentAssist],
	betroffenenanfrage: [DocumentAssist, DraftAssist],
	datenpanne: [DocumentAssist, DraftAssist],
	dsfa: [DocumentAssist, DraftAssist],
	feststellungen: [DraftAssist],
	'ki-einfuehrung': [DocumentAssist],
	'ki-register': [DocumentAssist],
	pruefkatalog: [DocumentAssist],
	'software-einfuehrung': [DocumentAssist],
	'tom-katalog': [DocumentAssist],
	'tom-pruefung': [DocumentAssist],
	vorgang: [DraftAssist],
	vvt: [DocumentAssist]
};

/** the helpers that also work without a model on the server, with the one on the user's computer */
export const localAssists = (slug: string): Component<AssistProps>[] =>
	documentReadings[slug]?.local ? [DocumentAssist] : [];
