import { describe, expect, it } from 'vitest';
import { adviceTopics } from '../advice.js';
import { definition as contract } from '../avv-pruefung/definition.js';
import { definition as checklist } from '../pruefkatalog/definition.js';
import { GAPS, noteSteps } from './gap-advice.js';

const contractGaps = (data = contract.example!) => adviceTopics['avv-pruefung']!(data, GAPS, 'de');
const checklistGaps = (data = checklist.example!) => adviceTopics.pruefkatalog!(data, GAPS, 'de');

describe('the gaps of a checklist', () => {
	it('lists points not met before those met in part, with their notes as facts', () => {
		const topic = checklistGaps()!;
		expect(topic.options.map(({ key, status }) => [key, status])).toEqual([
			['q_dsgvo_5', 'nicht erfüllt'],
			['q_dsgvo_6', 'teilweise erfüllt']
		]);
		expect(topic.facts).toContain('Notiz zu q_dsgvo_6: Soll: jährliche Schulung');
		expect(topic.facts).toContain('Geprüfter Bereich: Personalabteilung');
	});

	it('takes the clauses of the counterparty’s role, and never names the counterparty', () => {
		const topic = contractGaps()!;
		expect(topic.options.map(({ key }) => key)).toEqual(['lit_d']);
		expect(topic.facts).not.toContain('Muster GmbH');
		expect(contractGaps({ ...contract.example!, beziehung: 'gemeinsam' })).toBeNull();
	});

	it('is empty without a gap or a template', () => {
		expect(contractGaps({ ...contract.example!, lit_d: 'ja' })).toBeNull();
		expect(checklistGaps({ titel: 'Eigene Fragen' })).toBeNull();
	});
});

describe('noteSteps', () => {
	const step = { key: 'lit_d', label: '', why: 'Weil.', how: 'Verlangen Sie eine Liste.' };

	it('adds the step after the note, once', () => {
		const first = noteSteps({ lit_d_notiz: 'Pauschal erlaubt.' }, [step], 'de');
		expect(first).toEqual({
			lit_d_notiz: 'Pauschal erlaubt. · Nächster Schritt: Verlangen Sie eine Liste.'
		});
		expect(noteSteps(first, [step], 'de')).toEqual(first);
		expect(noteSteps({}, [step], 'en')).toEqual({
			lit_d_notiz: 'Next step: Verlangen Sie eine Liste.'
		});
	});
});
