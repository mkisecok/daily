import { describe, expect, it } from 'vitest';
import { searchIndex } from '../server/normen.js';
import { answerFrom, askInput, mentions, passagesFor, refOf, retrieve, terms } from './ask.js';

const de = searchIndex('de');
const en = searchIndex('en');
const refs = (question: string, index = de) => retrieve(index, question).map(refOf);

describe('finding the provisions for a question', () => {
	it('drops stop words and cuts long words to their stem', () => {
		expect(terms('Wann muss eine Datenpanne gemeldet werden?')).toEqual(['datenpan', 'gemeld']);
	});

	it('puts a provision named in the question first', () => {
		expect(refs('Was verlangt Art. 30 DSGVO?')[0]).toBe('dsgvo/art-30');
		expect(refs('Gilt § 26 BDSG noch?')[0]).toBe('bdsg/p-26');
	});

	it('finds the provisions on a topic', () => {
		expect(
			refs(
				'Frist für die Meldung einer Verletzung des Schutzes personenbezogener Daten an die Aufsichtsbehörde'
			)
		).toContain('dsgvo/art-33');
		expect(refs('Datenschutz-Folgenabschätzung')).toContain('dsgvo/art-35');
		expect(refs('obligations of deployers of high-risk AI systems', en)).toContain('ki-vo/art-26');
	});
});

describe('the provisions a model names', () => {
	const question = 'Ein Laptop mit Kundendaten wurde gestohlen.';

	it('come first, with the search behind them', () => {
		const found = passagesFor(de, question, '1. Art. 33 DSGVO\n2. § 26 BDSG').map(refOf);
		expect(found.slice(0, 2)).toEqual(['dsgvo/art-33', 'bdsg/p-26']);
		expect(passagesFor(de, 'Meldung an die Aufsichtsbehörde', 'Art. 5 DSGVO')).toHaveLength(8);
		expect(passagesFor(en, question, 'Art. 33 GDPR').map(refOf)[0]).toBe('dsgvo/art-33');
	});

	it('count only where Daily has their text', () => {
		const searched = retrieve(de, question);
		expect(passagesFor(de, question, 'Art. 400 DSGVO, § 7 UWG')).toEqual(searched);
	});
});

describe('reading references', () => {
	it('takes the law after paragraph and point', () => {
		expect(mentions('nach Art. 6 Abs. 1 lit. f DSGVO und § 26 BDSG')).toEqual([
			{ text: 'Art. 6', number: '6', law: 'dsgvo' },
			{ text: '§ 26', number: '26', law: 'bdsg' }
		]);
	});
});

describe('the answer', () => {
	const passages = retrieve(de, 'Art. 33 DSGVO Meldung');
	const art33 = passages.find((p) => refOf(p) === 'dsgvo/art-33')!;

	it('gives each provision with its ref, label and text', () => {
		expect(askInput('Frage?', [art33])).toContain('[dsgvo/art-33] Art. 33 DSGVO');
	});

	it('keeps only citations of provisions that were given', () => {
		const answer = answerFrom(
			JSON.stringify({
				answer: 'Binnen 72 Stunden nach Art. 33 Abs. 1 DSGVO.',
				cites: [
					{ ref: 'dsgvo/art-33', why: 'Meldefrist.' },
					{ ref: 'dsgvo/art-99', why: 'erfunden' }
				]
			}),
			passages
		)!;
		expect(answer.cites.map(refOf)).toEqual(['dsgvo/art-33']);
		expect(answer.cites[0].label).toBe('Art. 33 DSGVO');
		expect(answer.unbacked).toEqual([]);
	});

	it('flags provisions the answer names without citing them', () => {
		const answer = answerFrom(
			JSON.stringify({
				answer: 'Nach Art. 33 DSGVO und Art. 34 DSGVO.',
				cites: [{ ref: 'dsgvo/art-33', why: '' }]
			}),
			passages
		)!;
		expect(answer.unbacked).toEqual(['Art. 34 DSGVO']);
	});

	it('gives no answer without a valid citation, and null for junk', () => {
		expect(
			answerFrom(JSON.stringify({ answer: 'Ja.', cites: [{ ref: 'x/y' }] }), passages)
		).toEqual({ answer: null, cites: [], unbacked: [] });
		expect(answerFrom('kein JSON', passages)).toBeNull();
	});
});
