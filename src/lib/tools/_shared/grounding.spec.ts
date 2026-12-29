import { describe, expect, it } from 'vitest';
import {
	groundedDate,
	groundedMoment,
	isRestated,
	momentsIn,
	namesNumber,
	receiptIn
} from './grounding.js';

describe('momentsIn', () => {
	it.each([
		['Gesendet: Montag, 28. Dezember 2026 09:14', '2026-12-28', '09:14'],
		['Date: Mon, 28 Dec 2026 9:14 pm', '2026-12-28', '21:14'],
		['am 3.12.26 um 9 Uhr', '2026-12-03', '09:00'],
		['am 24. Dezember 2026 gegen 16.30 Uhr', '2026-12-24', '16:30'],
		['2026-12-28T09:14', '2026-12-28', '09:14'],
		['by December 3, 2026', '2026-12-03', null],
		['bis zum 1. März 2027', '2027-03-01', null]
	])('reads %s', (text, date, time) => {
		expect(momentsIn(text)).toEqual([{ date, time }]);
	});

	it('takes neither a reference nor a day that does not exist for a date', () => {
		expect(momentsIn('Az. 43.2.1-8812/26, am 31.02.2027')).toEqual([]);
	});
});

describe('grounding a date', () => {
	it('drops a date the passage does not name', () => {
		expect(groundedDate('2027-01-18', 'Antwort bis zum 18. Januar 2027.')).toBe('2027-01-18');
		expect(groundedDate('2027-01-19', 'Antwort bis zum 18. Januar 2027.')).toBeNull();
		expect(groundedDate('2027-01-18', 'Antwort binnen zwei Wochen.')).toBeNull();
	});

	it('counts "gestern" back from the date of the message', () => {
		const passage = 'Gesendet: 28.12.2026 09:02 … Gestern um 8:15 Uhr fiel es auf.';
		expect(groundedMoment('2026-12-27T08:15', passage)).toEqual({
			date: '2026-12-27',
			time: '08:15'
		});
		expect(groundedMoment('2026-12-28T08:15', passage)).toBeNull();
	});
});

describe('receiptIn', () => {
	it('takes the earliest of several e-mails, since forwarding does not restart the period', () => {
		const mails = `Gesendet: 30.12.2026 11:00\nBitte übernehmen.\n\n> Gesendet: 28.12.2026 09:14\n> Bitte löschen Sie alles.`;
		expect(receiptIn(mails)).toMatchObject({ date: '2026-12-28', time: '09:14' });
	});

	it('prefers a note of receipt, and never takes the date of a letter for it', () => {
		expect(receiptIn('Köln, 3.12.2026\nEingegangen: 7.12.2026')?.date).toBe('2026-12-07');
		expect(receiptIn('Datum: 3.12.2026\nBitte löschen Sie alles.')).toBeNull();
	});
});

describe('numbers and names', () => {
	it.each([
		[1200, 'rund 1.200 Kunden', true],
		[60, 'etwa sechzig Patienten', true],
		[3, 'drei Personen', true],
		[1, 'eine Kundin', true],
		[12, 'am 12.12.2026', false],
		[20, 'rund 1.200 Kunden', false]
	])('finds %i in "%s": %s', (value, passage, found) => {
		expect(namesNumber(value, passage)).toBe(found);
	});

	it('knows a restated name from an added one', () => {
		expect(isRestated('Führungskräfte', 'Zugriff hat die jeweilige Führungskraft.')).toBe(true);
		expect(isRestated('LfDI Bremen', 'Die Landesbeauftragte für Datenschutz')).toBe(false);
	});
});
