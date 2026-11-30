import type { Component } from 'svelte';
import type { RecordToolDefinition } from '../records/types.js';
import type { FormValues } from '../records/ui/inputs.js';
import ContractAssist from './avv-pruefung/ContractAssist.svelte';

/**
 * an AI helper above a record form, by tool slug. Shown only when the
 * deployment has a model and the active organisation switched AI on.
 */
export const recordAssists: Partial<
	Record<
		string,
		Component<{ definition: RecordToolDefinition; apply: (patch: FormValues) => void }>
	>
> = {
	'avv-pruefung': ContractAssist
};
