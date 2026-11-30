import type { RecordTool, RecordToolDefinition } from '../records/types.js';

const L = (de: string, en: string) => ({ de, en });

export const TIME = 'zeiten';

/**
 * time spent on a matter, for billing and for the activity report. It runs
 * on the records framework, so entries are scoped to the client, keep a
 * history and travel with the backup; it is not part of the catalogue and
 * is entered on the matter itself.
 */
export const definition: RecordToolDefinition = {
	slug: TIME,
	version: 1,
	intro: L('', ''),
	sources: [],
	titleField: 'taetigkeit',
	sections: [
		{
			id: 'zeit',
			title: L('Zeit', 'Time'),
			fields: [
				{
					id: 'vorgang',
					type: 'reference',
					tool: 'vorgang',
					label: L('Vorgang', 'Matter'),
					required: true
				},
				{ id: 'datum', type: 'date', label: L('Datum', 'Date'), required: true },
				{
					id: 'minuten',
					type: 'number',
					label: L('Dauer', 'Duration'),
					unit: L('Min.', 'min'),
					min: 1,
					integer: true,
					required: true
				},
				{
					id: 'taetigkeit',
					type: 'text',
					label: L('Tätigkeit', 'Activity'),
					required: true,
					listColumn: true
				},
				{ id: 'abrechenbar', type: 'boolean', label: L('Abrechenbar', 'Billable') }
			]
		}
	]
};

export const time: RecordTool = {
	manifest: {
		slug: TIME,
		category: 'datenschutz',
		status: 'stable',
		shape: 'register',
		version: definition.version,
		name: L('Zeiten', 'Time'),
		summary: L('', ''),
		legalBasis: []
	},
	definition,
	engine: {}
};
