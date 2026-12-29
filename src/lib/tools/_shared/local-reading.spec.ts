import { describe, expect, it } from 'vitest';
import { readLocally, sentencesOf, toSuggestions } from './local-reading.js';
import type { Point } from './reading.js';

const POINTS: Point[] = [
	{ id: 'name', kind: 'text', ask: 'Name?' },
	{ id: 'wer', kind: 'multiselect', ask: 'Wer?', values: ['kunden', 'bewerber'] },
	{ id: 'frist', kind: 'text', ask: 'Wann gelöscht?', mentions: /lösch/i }
];
const SENTENCES = ['Kunden bestellen online.', 'Wir liefern.', 'Nach drei Jahren löschen wir.'];

const suggest = (answer: unknown) => toSuggestions(JSON.stringify(answer), SENTENCES, POINTS);

describe('sentencesOf', () => {
	it('ends a sentence at a line break too, and leaves out empty lines', () => {
		expect(sentencesOf('Newsletter\n\nWer: Marketing\nEr geht raus. Alle zwei Wochen.')).toEqual([
			'Newsletter',
			'Wer: Marketing',
			'Er geht raus.',
			'Alle zwei Wochen.'
		]);
	});

	it('joins a sentence that a PDF or an e-mail broke at the page width', () => {
		const page = [
			'Der Vorstand führt die Mitglieder in einer Excel-Tabel-',
			'le mit Name und IBAN. Die Liste liegt verschlüsselt auf',
			'dem Laptop. Wir nutzen Kontaktdaten für die Beitrags-',
			'und Spielverwaltung, die Einladung geht an die E-Mail-',
			'Adresse. Nach dem Austritt löschen wir die Einträge der',
			'\f',
			'Mitglieder.'
		].join('\n');
		expect(sentencesOf(page)).toEqual([
			'Der Vorstand führt die Mitglieder in einer Excel-Tabelle mit Name und IBAN.',
			'Die Liste liegt verschlüsselt auf dem Laptop.',
			'Wir nutzen Kontaktdaten für die Beitrags- und Spielverwaltung, die Einladung geht an die E-Mail-Adresse.',
			'Nach dem Austritt löschen wir die Einträge der Mitglieder.'
		]);
	});

	it('keeps a table row together that its narrow column broke', () => {
		const table = [
			'2. Zugangskontrolle',
			'3 Sicherung des Netzwerks gegen Zugriffe von außen',
			'(Firewalls, Einrichtung',
			'einer demilitarisierten Zone)',
			'X durch jeweiligen',
			'Rechenzentrums-',
			'betreiber',
			'4 Sicherung von Arbeitsplätzen (zum Beispiel',
			'Bildschirmsperre)',
			'X'
		].join('\n');
		expect(sentencesOf(table)).toEqual([
			'2. Zugangskontrolle',
			'3 Sicherung des Netzwerks gegen Zugriffe von außen (Firewalls, Einrichtung einer demilitarisierten Zone)',
			'X durch jeweiligen',
			'Rechenzentrumsbetreiber',
			'4 Sicherung von Arbeitsplätzen (zum Beispiel Bildschirmsperre)',
			'X'
		]);
	});

	it('does not join the rest of the text to a bracket that is never closed', () => {
		const rows = Array.from({ length: 20 }, (_, i) => `Maßnahme ${i} ist hier umgesetzt`);
		const text = ['Erste Zeile (ohne Ende', ...rows, 'und noch eine Zeile mit genug Zeichen'];
		expect(sentencesOf(text.join('\n')).length).toBeGreaterThan(10);
	});

	it('does not end a sentence at the day of a date', () => {
		expect(sentencesOf('Antworten Sie bis zum 18. Januar 2027. Mai ist zu spät.')).toEqual([
			'Antworten Sie bis zum 18. Januar 2027.',
			'Mai ist zu spät.'
		]);
	});

	it('does not end a sentence at an abbreviation', () => {
		expect(
			sentencesOf('Zugang nur gesichert, z. B. per VPN. Verträge nach Art. 28 DSGVO.')
		).toEqual(['Zugang nur gesichert, z. B. per VPN.', 'Verträge nach Art. 28 DSGVO.']);
	});

	it.each([
		['a short list', ['Vorname', 'Nachname', 'Anschrift']],
		[
			'list items',
			[
				'- Name und Anschrift der Kundinnen und Kunden',
				'- Bestellungen der letzten drei Kalenderjahre'
			]
		],
		[
			'lines of a form',
			[
				'Fachbereich: Marketing und Vertrieb International',
				'Ansprechpartner: Leitung Marketing und Vertrieb'
			]
		],
		[
			'table rows',
			[
				'Automatische Löschung von Bewerberdaten | umgesetzt | nachts',
				'Löschkonzept mit Fristen je Datenart | umgesetzt | beim DSB'
			]
		],
		[
			'items without a bullet',
			[
				'Zutritt zum Serverraum nur mit Chipkarte',
				'Alarmanlage mit Meldung an den Wachdienst',
				'Besucher werden am Empfang abgeholt'
			]
		],
		[
			'a heading',
			['Bestellungen im Shop', 'Kunden bestellen mit Name und Lieferadresse im Onlineshop']
		]
	])('keeps %s apart', (_, lines) => {
		expect(sentencesOf(lines.join('\n'))).toEqual(lines);
	});
});

describe('toSuggestions', () => {
	it('quotes the cited sentences from the document, in the order of the fields', () => {
		expect(
			suggest({
				wer: { saetze: [1], wert: ['kunden', 'aliens'] },
				name: { saetze: [3, 1], wert: 'Bestellungen' }
			})
		).toEqual([
			{
				field: 'name',
				value: 'Bestellungen',
				where: null,
				quote: 'Kunden bestellen online. … Nach drei Jahren löschen wir.',
				backed: true
			},
			{
				field: 'wer',
				value: ['kunden'],
				where: null,
				quote: 'Kunden bestellen online.',
				backed: true
			}
		]);
	});

	it('drops an answer without a sentence of the document', () => {
		expect(suggest({ name: { saetze: [9], wert: 'Bestellungen' } })).toEqual([]);
		expect(suggest({ name: { saetze: [], wert: 'Bestellungen' } })).toEqual([]);
		expect(suggest({ name: null })).toEqual([]);
	});

	it('drops an answer whose sentence does not speak of the field', () => {
		expect(suggest({ frist: { saetze: [2], wert: 'nach der Lieferung' } })).toEqual([]);
		expect(suggest({ frist: { saetze: [3], wert: 'nach drei Jahren' } })).toHaveLength(1);
	});

	it('takes "keine" for silence, not for an answer', () => {
		expect(suggest({ name: { saetze: [1], wert: 'Keine Angabe' } })).toEqual([]);
		expect(suggest({ name: { saetze: [1], wert: 'Vertrieb (nicht explizit genannt)' } })).toEqual(
			[]
		);
		expect(suggest({ name: { saetze: [1], wert: 'Keineswegs-Shop' } })).toHaveLength(1);
	});

	it('is null when the answer is cut off or no object', () => {
		expect(toSuggestions('{"name": {"sae', SENTENCES, POINTS)).toBeNull();
		expect(toSuggestions('null', SENTENCES, POINTS)).toBeNull();
	});
});

describe('readLocally', () => {
	it('sends the numbered text to this computer only, and applies the last check', async () => {
		let url = '';
		let body = { messages: [{ content: '' }], format: { properties: {} } };
		const fetchFn: typeof fetch = async (input, init) => {
			url = String(input);
			body = JSON.parse(String(init?.body));
			const answer = {
				name: { saetze: [1], wert: 'Bestellungen' },
				wer: { saetze: [1], wert: ['kunden'] }
			};
			return Response.json({ message: { content: JSON.stringify(answer) } });
		};
		const suggestions = await readLocally(
			{ intro: 'Du liest.', check: (found) => found.filter(({ field }) => field !== 'name') },
			POINTS,
			SENTENCES.join(' '),
			{ signal: new AbortController().signal, fetchFn }
		);
		expect(url).toBe('http://127.0.0.1:11434/api/chat');
		expect(body.messages.at(-1)?.content).toContain('[2] Wir liefern.');
		expect(Object.keys(body.format.properties)).toEqual(['name', 'wer', 'frist']);
		expect(suggestions?.map(({ field }) => field)).toEqual(['wer']);
	});
});
