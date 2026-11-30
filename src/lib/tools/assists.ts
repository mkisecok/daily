import type { Component } from 'svelte';
import type { Details } from '../organisation/slots.js';
import type { RecordData, RecordToolDefinition } from '../records/types.js';
import type { FormValues } from '../records/ui/inputs.js';
import DraftAssist from './_shared/DraftAssist.svelte';
import ContractAssist from './avv-pruefung/ContractAssist.svelte';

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
 * an AI helper above a record form, by tool slug. Shown only when the
 * deployment has a model and the active organisation switched AI on.
 */
export const recordAssists: Partial<Record<string, Component<AssistProps>>> = {
	'avv-pruefung': ContractAssist,
	betroffenenanfrage: DraftAssist,
	datenpanne: DraftAssist,
	dsfa: DraftAssist,
	feststellungen: DraftAssist
};
