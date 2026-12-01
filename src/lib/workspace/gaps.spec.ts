import { describe, expect, it } from 'vitest';
import type { RecordData, StoredRecord } from '../records/types.js';
import { registerGaps } from './gaps.js';

let n = 0;
const record = (toolSlug: string, data: RecordData, archived = false): StoredRecord => ({
	id: `${toolSlug}-${++n}`,
	toolSlug,
	definitionVersion: 1,
	state: null,
	title: String(data.bezeichnung ?? toolSlug),
	data,
	version: 1,
	createdAt: '2026-11-01T09:00:00.000Z',
	updatedAt: '2026-11-01T09:00:00.000Z',
	archivedAt: archived ? '2026-11-02T09:00:00.000Z' : null
});
const ids = (lists: Parameters<typeof registerGaps>[0]) =>
	registerGaps(lists).map((g) => g.id.split(':')[0]);

describe('gaps between registers', () => {
	const payroll = record('vvt', {
		bezeichnung: 'Lohnabrechnung',
		rolle: 'verantwortlicher',
		empfaenger: ['auftragsverarbeiter'],
		dsfa: 'erforderlich'
	});

	it('names a processor without a contract check, a DPIA not started and missing measures', () => {
		const gaps = registerGaps({ vvt: [payroll] });
		expect(gaps.map((g) => g.id)).toEqual([
			`avv:${payroll.id}`,
			`dsfa:${payroll.id}`,
			`tom:${payroll.id}`
		]);
		expect(gaps[0]).toMatchObject({
			record: { id: payroll.id, title: 'Lohnabrechnung' },
			fix: { tool: 'avv-pruefung', field: 'vvt' },
			cite: { law: 'DSGVO', ref: 'Art. 28 Abs. 3' }
		});
	});

	it('is closed by the linked entries, or by measures described in the entry', () => {
		expect(
			ids({
				vvt: [payroll],
				'avv-pruefung': [record('avv-pruefung', { vvt: payroll.id })],
				dsfa: [record('dsfa', { vvt: payroll.id })],
				'tom-katalog': [record('tom-katalog', { vvt: payroll.id })]
			})
		).toEqual([]);
		expect(
			ids({ vvt: [{ ...payroll, data: { ...payroll.data, tom: 'Verschlüsselung' } }] })
		).toEqual(['avv', 'dsfa']);
	});

	it('ignores archived entries on both sides', () => {
		expect(ids({ vvt: [record('vvt', { ...payroll.data }, true)] })).toEqual([]);
		expect(
			ids({ vvt: [payroll], 'avv-pruefung': [record('avv-pruefung', { vvt: payroll.id }, true)] })
		).toContain('avv');
	});

	it('asks nothing of a processor’s own record, or of a DPIA not required', () => {
		const own = record('vvt', {
			rolle: 'auftragsverarbeiter',
			empfaenger: ['auftragsverarbeiter'],
			dsfa: 'nicht_erforderlich',
			tom: 'siehe TOM'
		});
		expect(ids({ vvt: [own] })).toEqual([]);
	});

	it('asks for an Art. 26 check of joint control, which no processor contract closes', () => {
		const shared = record('vvt', { rolle: 'gemeinsam', tom: 'x' });
		const contract = record('avv-pruefung', { vvt: shared.id });
		expect(registerGaps({ vvt: [shared], 'avv-pruefung': [contract] })).toMatchObject([
			{ id: `art26:${shared.id}`, cite: { ref: 'Art. 26 Abs. 1' }, fix: { tool: 'avv-pruefung' } }
		]);
		const arrangement = record('avv-pruefung', { vvt: shared.id, beziehung: 'gemeinsam' });
		expect(ids({ vvt: [shared], 'avv-pruefung': [arrangement] })).toEqual([]);
		// an arrangement is no processor contract
		expect(
			ids({
				vvt: [payroll],
				'avv-pruefung': [{ ...arrangement, data: { vvt: payroll.id, beziehung: 'gemeinsam' } }]
			})
		).toContain('avv');
	});

	it('names a DPIA marked as done but not linked', () => {
		const done = record('vvt', { dsfa: 'durchgefuehrt', tom: 'x' });
		expect(registerGaps({ vvt: [done] })[0]!.text.de).toContain('als durchgeführt vermerkt');
	});

	it('asks for AI literacy once AI systems are registered', () => {
		const chat = record('ki-register', { name: 'Chatbot' });
		expect(registerGaps({ 'ki-register': [chat] })).toMatchObject([
			{ id: 'ki-kompetenz', area: 'ki', record: null, cite: { law: 'KI-VO', ref: 'Art. 4' } }
		]);
		expect(
			ids({
				'ki-register': [chat],
				schulungsnachweis: [record('schulungsnachweis', { themen: ['grundlagen', 'ki'] })]
			})
		).toEqual([]);
		expect(ids({ schulungsnachweis: [] })).toEqual([]);
	});
});
