import { describe, expect, it } from 'vitest';
import { fieldById } from '../../records/validate.js';
import { definition as breach } from '../datenpanne/definition.js';
import { notice } from '../datenpanne/letter.js';
import { definition as request } from '../betroffenenanfrage/definition.js';
import { done, refusal } from '../betroffenenanfrage/letter.js';
import { letterDrafts } from '../drafts.js';
import { dsfaDrafts } from '../dsfa/drafts.js';
import { definition as dpia } from '../dsfa/definition.js';
import { action, wording } from '../feststellungen/drafts.js';
import { getRecordTool } from '../registry.js';
import { compose, factsOf, missing, strayFigures, systemFor, withoutMarkup } from './letters.js';

describe('letter drafts', () => {
	it('name only fields of their tool, and a textarea to go into', () => {
		for (const [slug, drafts] of Object.entries(letterDrafts)) {
			const definition = getRecordTool(slug)!.definition;
			for (const draft of drafts!) {
				expect(fieldById(definition, draft.field)?.type, `${slug} ${draft.id}`).toBe('textarea');
				for (const id of [...draft.needs, ...draft.facts]) {
					expect(fieldById(definition, id), `${slug} ${draft.id} ${id}`).toBeDefined();
				}
			}
		}
	});

	it('say what the model must not do, in the letter’s language', () => {
		expect(systemFor(notice, 'de')).toContain('Write in German.');
		expect(systemFor(notice, 'en')).toContain('Write in English.');
		expect(systemFor(notice, 'de')).toContain('Never add dates');
	});
});

describe('a draft that comes back', () => {
	it('loses its markdown, but keeps the star inside a word', () => {
		expect(withoutMarkup('## Lage\nDas Urteil lautet *„Erfüllt“*, **wesentlich** ist')).toBe(
			'Lage\nDas Urteil lautet „Erfüllt“, wesentlich ist'
		);
		expect(withoutMarkup('Kolleg*innen und Kund*innen')).toBe('Kolleg*innen und Kund*innen');
	});

	it('names each figure that was not given, once', () => {
		expect(strayFigures('12 von 40, noch einmal 40', '12 Akten')).toEqual(['40']);
	});

	it('takes a duration with its unit, and an article number for no figure', () => {
		const given = 'Art. 14 DSGVO, § 7 BDSG; 30 Tage, binnen 72 Stunden';
		expect(strayFigures('Speichern Sie 7–14 Tage statt 30 Tage.', given)).toEqual(['7', '14']);
		expect(strayFigures('1. Die 30-tägige Frist nach § 4 Abs. 1 und 3 BDSG', given)).toEqual([]);
		expect(strayFigures('Nach Art. 33 Abs. 1 DSGVO binnen 72 Stunden.', given)).toEqual([]);
	});
});

describe('breach communication', () => {
	it('is due for a high risk without an exception', () => {
		expect(notice.applies({ risiko: 'hoch' })).toBe(true);
		expect(notice.applies({ risiko: 'hoch', ausnahme: 'unzugaenglich' })).toBe(false);
		expect(notice.applies({ risiko: 'risiko' })).toBe(false);
	});

	it('needs what happened, the consequences and the measures', () => {
		expect(missing(notice, { risiko: 'hoch', beschreibung: 'x' })).toEqual([
			'folgen',
			'massnahmen'
		]);
	});

	it('gives the facts with labels and readable values, leaving out empty ones', () => {
		const facts = factsOf(
			breach,
			notice,
			{
				beschreibung: 'Ein Laptop wurde gestohlen.',
				art: ['vertraulichkeit'],
				verschluesselt: false,
				folgen: 'Missbrauch der Adressen möglich.',
				massnahmen: 'Passwörter zurückgesetzt.'
			},
			'de'
		);
		expect(facts).toContain('Was ist geschehen?: Ein Laptop wurde gestohlen.');
		expect(facts).toContain(
			'Wahrscheinliche Folgen für die Betroffenen: Missbrauch der Adressen möglich.'
		);
		expect(facts).toMatch(/unzugänglich.*: Nein/);
		expect(facts).not.toContain('Kenntnis am');
	});

	it('adds the DPO contact itself, or a marked gap', () => {
		const withDpo = compose(notice, 'Body.', {}, 'de', { dsb: 'Dr. Muster, dsb@example.de' });
		expect(withDpo).toBe(
			'Sehr geehrte Damen und Herren,\n\nBody.\n\nBei Fragen wenden Sie sich bitte an unsere Datenschutzbeauftragte bzw. unseren Datenschutzbeauftragten: Dr. Muster, dsb@example.de.\n\nMit freundlichen Grüßen'
		);
		expect(compose(notice, 'Body.', {}, 'en', {})).toContain('[name, phone, e-mail]');
	});
});

describe('replies to data subjects', () => {
	it('leave access alone and choose between done and refusal', () => {
		expect(done.applies({ rechte: ['auskunft'] })).toBe(false);
		expect(done.applies({ rechte: ['auskunft', 'loeschung'] })).toBe(true);
		expect(done.applies({ rechte: ['loeschung'], ablehnung: 'exzessiv' })).toBe(false);
		expect(refusal.applies({ rechte: ['auskunft'], ablehnung: 'exzessiv' })).toBe(true);
	});

	it('state the complaint and judicial remedy of Art. 12(4) in every refusal', () => {
		const letter = compose(refusal, 'Body.', {}, 'de', {});
		expect(letter).toContain('Art. 77 DSGVO');
		expect(letter).toContain('Art. 79 DSGVO');
		expect(letter).toContain('Art. 12 Abs. 4 DSGVO');
	});

	it('give rights by their labels', () => {
		const facts = factsOf(request, done, { rechte: ['loeschung'], massnahmen: 'Gelöscht.' }, 'en');
		expect(facts).toContain('Erasure (Art. 17)');
	});
});

describe('DPIA wording', () => {
	const risk = dsfaDrafts.find((d) => d.id === 'vertraulichkeit-risiko')!;
	const reasons = dsfaDrafts.find((d) => d.id === 'vertraulichkeit-begruendung')!;

	it('offers a risk text once threats are chosen and while it is missing', () => {
		expect(risk.applies({})).toBe(false);
		expect(risk.applies({ vertraulichkeit_gefaehrdungen: ['G 0.19'] })).toBe(true);
		expect(
			risk.applies({ vertraulichkeit_gefaehrdungen: ['G 0.19'], vertraulichkeit_beschreibung: 'x' })
		).toBe(false);
	});

	it('gives the level from the DSK matrix, so the model explains and never rates', () => {
		const data = {
			verarbeitung: 'Bewerberdaten im Portal.',
			vertraulichkeit_beschreibung: 'Offenlegung von Bewerbungen.',
			vertraulichkeit_w: '3',
			vertraulichkeit_s: '4'
		};
		expect(reasons.applies(data)).toBe(true);
		const facts = factsOf(dpia, reasons, data, 'de');
		expect(facts).toContain('Eintrittswahrscheinlichkeit: Substanziell');
		expect(facts).toContain('Risikostufe nach DSK-Matrix: hohes Risiko');
		expect(facts).toContain('Gewährleistungsziel: Unbefugte Offenlegung');
		expect(systemFor(reasons, 'de')).toContain('Never change or question a rating');
	});

	it('is a field text: no salutation or closing', () => {
		expect(compose(risk, ' Text. ', {}, 'de', {})).toBe('Text.');
	});
});

describe('audit finding wording', () => {
	it('proposes a corrective action only for nonconformities, from the root cause', () => {
		expect(action.applies({ kategorie: 'gering' })).toBe(true);
		expect(action.applies({ kategorie: 'hinweis' })).toBe(false);
		expect(missing(action, { kategorie: 'gering', sachverhalt: 'x' })).toEqual(['ursache']);
	});

	it('words the notes for every grading', () => {
		expect(wording.applies({ kategorie: 'positiv' })).toBe(true);
		expect(missing(wording, {})).toEqual(['sachverhalt']);
	});
});
