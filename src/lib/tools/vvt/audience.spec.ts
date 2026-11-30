import { describe, expect, it } from 'vitest';
import type { RecordData, StoredRecord } from '../../records/types.js';
import { definition } from './definition.js';
import { audienceHead, audienceParts, audiences } from './audience.js';

const example = definition.example as RecordData;
let n = 0;
const entry = (data: RecordData, archived = false): StoredRecord => ({
	id: `vvt-${++n}`,
	toolSlug: 'vvt',
	definitionVersion: definition.version,
	state: null,
	title: String(data.bezeichnung),
	data,
	version: 1,
	createdAt: '2026-11-01T09:00:00.000Z',
	updatedAt: '2026-11-01T09:00:00.000Z',
	archivedAt: archived ? '2026-11-02T09:00:00.000Z' : null
});

const payroll = entry({ ...example, bezeichnung: 'Lohnabrechnung', betroffene: ['beschaeftigte'] });
const time = entry({
	...example,
	bezeichnung: 'Zeiterfassung',
	betroffene: ['beschaeftigte'],
	rechtsgrundlagen: ['pflicht', 'interesse'],
	interessen: 'Nachweis der Arbeitszeit'
});
const newsletter = entry({
	...example,
	bezeichnung: 'Newsletter',
	betroffene: ['kunden'],
	rechtsgrundlagen: ['einwilligung']
});
const processor = entry({
	...example,
	bezeichnung: 'Lohnbuchhaltung für Mandanten',
	rolle: 'auftragsverarbeiter',
	betroffene: ['beschaeftigte']
});
const old = entry({ ...example, bezeichnung: 'Alt', betroffene: ['bewerber'] }, true);
const all = [payroll, time, newsletter, processor, old];

describe('privacy notice for a group of data subjects', () => {
	it('offers the groups the live entries of a controller name', () => {
		expect(audiences(all, 'de')).toEqual([
			{ value: 'beschaeftigte', label: 'Beschäftigte' },
			{ value: 'kunden', label: 'Kunden' }
		]);
	});

	it('names controller and DPO once, then every processing of the group, then the rights once', () => {
		const parts = audienceParts(all, 'beschaeftigte', 'de', 'Muster GmbH', { dsb: 'Dr. Schmidt' });
		expect(parts.map((p) => p.title)).toEqual([
			'Verantwortlicher und Datenschutzbeauftragte',
			'1. Lohnabrechnung',
			'2. Zeiterfassung',
			'Ihre Rechte'
		]);
		expect(parts[0]!.rows.map((r) => [r.label, r.value])).toEqual([
			['Verantwortlicher und Kontakt', 'Muster GmbH'],
			['Datenschutzbeauftragte: Kontakt', 'Dr. Schmidt']
		]);
		const processing = parts[1]!.rows.map((r) => r.label);
		expect(processing).toContain('Zwecke der Verarbeitung');
		expect(processing).toContain('Speicherdauer');
		expect(processing).not.toContain('Ihre Rechte');
		expect(parts[1]!.rows.every((r) => r.letter === '')).toBe(true);
		// legitimate interests of one processing bring the right to object, once
		expect(parts[2]!.rows.map((r) => r.label)).toContain(
			'Berechtigte Interessen, die verfolgt werden'
		);
		expect(parts.at(-1)!.rows.map((r) => r.label)).toEqual([
			'Ihre Rechte',
			'Widerspruchsrecht',
			'Beschwerderecht'
		]);
	});

	it('adds the withdrawal of consent only where a processing rests on consent', () => {
		const rights = audienceParts(all, 'kunden', 'de', 'Muster GmbH').at(-1)!.rows;
		expect(rights.map((r) => r.label)).toContain('Widerruf der Einwilligung');
	});

	it('heads the notice with the group and how many processing activities it covers', () => {
		const head = audienceHead('beschaeftigte', 2, 'Muster GmbH', 'de', new Date('2026-11-30'));
		expect(head.map((r) => [r.label, r.value])).toEqual([
			['Verantwortlicher', 'Muster GmbH'],
			['Für', 'Beschäftigte'],
			['Verarbeitungen', '2'],
			['Stand', '30.11.2026']
		]);
	});
});
