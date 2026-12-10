import { describe, expect, it } from 'vitest';
import { referenceFields } from '../../records/links.js';
import type { RecordData } from '../../records/types.js';
import { validateRecord } from '../../records/validate.js';
import { definition, engine } from './engine.js';

const assess = (data: RecordData) =>
	engine.assess!({ state: null, data: validateRecord(definition, data).data })!;

describe('Auditbericht', () => {
	it('composes the referenced audit', () => {
		expect(definition.composes).toEqual(['audit']);
		expect(referenceFields(definition).map((f) => [f.id, f.tool])).toEqual([
			['audit', 'auditprogramm']
		]);
		expect(validateRecord(definition, {}).errors).toMatchObject({
			audit: 'required',
			zusammenfassung: 'required'
		});
	});

	it('is a draft until approved and asks for conclusion, recommendations and distribution', () => {
		const draft = assess({ titel: 'Bericht', audit: 'a1', zusammenfassung: 's' });
		expect(draft.outcome).toBe('entwurf');
		const notes = draft.notes!.map((n) => n.de).join('\n');
		expect(notes).toContain('Gesamturteil');
		expect(notes).toContain('Empfehlungen');
		expect(notes).toContain('Verteiler');
		const approved = assess({
			titel: 'Bericht',
			audit: 'a1',
			zusammenfassung: 's',
			gesamturteil: 'nicht_konform',
			freigegeben_am: '2026-12-01'
		});
		expect(approved).toMatchObject({ outcome: 'freigegeben', verdict: 'positive' });
	});

	it('needs no recommendations for a conforming audit', () => {
		const result = assess({
			titel: 'Bericht',
			audit: 'a1',
			zusammenfassung: 's',
			gesamturteil: 'konform',
			ziele_erreicht: 'ja',
			verteiler: 'Geschäftsführung',
			freigegeben_am: '2026-12-01'
		});
		expect(result).toMatchObject({ outcome: 'freigegeben', verdict: 'negative' });
		expect(result.notes).toEqual([]);
	});

	it('asks for recommendations when there are nonconformities', () => {
		const result = assess({
			titel: 'Bericht',
			audit: 'a1',
			zusammenfassung: 's',
			gesamturteil: 'abweichungen',
			ziele_erreicht: 'ja',
			verteiler: 'Geschäftsführung'
		});
		expect(result.outcome).toBe('entwurf');
		expect(result.notes!.map((n) => n.de)).toEqual([
			'Empfehlungen für die Behebung der Abweichungen ergänzen.',
			'Folgemaßnahmen festlegen: wie und bis wann die Korrekturmaßnahmen nachgewiesen oder in einem Nachaudit geprüft werden (ISO 19011 Kap. 6.7).'
		]);
		const withAdvice = assess({
			titel: 'Bericht',
			audit: 'a1',
			zusammenfassung: 's',
			gesamturteil: 'abweichungen',
			ziele_erreicht: 'ja',
			empfehlungen: 'Schulung',
			folgemassnahmen: 'Nachweise bis 31.01.2027, Prüfung im nächsten Audit',
			verteiler: 'Geschäftsführung',
			freigegeben_am: '2026-12-01'
		});
		expect(withAdvice).toMatchObject({ verdict: 'negative', notes: [] });
	});

	it('asks whether the objectives were achieved, and why not', () => {
		const base = { titel: 'Bericht', audit: 'a1', zusammenfassung: 's', gesamturteil: 'konform' };
		const notes = (data: RecordData) => assess({ ...base, ...data }).notes!.map((n) => n.de);
		expect(notes({})).toContain(
			'Festhalten, ob die Auditziele erreicht wurden (ISO 19011 Kap. 6.5.1).'
		);
		expect(notes({ ziele_erreicht: 'teilweise' })).toContain(
			'Begründen, warum die Auditziele nicht vollständig erreicht wurden.'
		);
		expect(
			notes({ ziele_erreicht: 'teilweise', ziele_hinweis: 'Lohnbüro nicht geprüft' })
		).not.toContain('Begründen, warum die Auditziele nicht vollständig erreicht wurden.');
	});

	it('flags judging words in the summary', () => {
		const result = assess({
			titel: 'Bericht',
			audit: 'a1',
			zusammenfassung:
				'Die Personalabteilung arbeitet pflichtbewusst und hat die Einwilligung umfassend geregelt.',
			ziele_erreicht: 'ja'
		});
		expect(result.notes!.map((n) => n.de).join('\n')).toContain('„pflichtbewusst“, „umfassend“');
	});
});
