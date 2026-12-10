import { describe, expect, it } from 'vitest';
import type { RecordData } from '../../records/types.js';
import { validateRecord } from '../../records/validate.js';
import { applyTransition } from '../../records/workflow.js';
import { definition, engine } from './engine.js';

function view(data: RecordData, state = 'offen') {
	return { state, data: validateRecord(definition, data).data };
}
const finding: RecordData = {
	titel: 'Kein Wiederherstellungstest',
	audit: 'audit-1',
	kategorie: 'wesentlich',
	anforderung: 'Art. 32 Abs. 1 lit. c DSGVO',
	sachverhalt: 'Seit zwei Jahren kein Test',
	nachweis: 'Interview IT-Leitung',
	ursache: 'Keine Zuständigkeit festgelegt',
	massnahme: 'Halbjährlicher Test mit Protokoll',
	verantwortlich: 'IT-Leitung',
	frist: '2026-12-15'
};
const assess = (data: RecordData, state?: string) => engine.assess!(view(data, state))!;

describe('Feststellungen', () => {
	it('grades open findings by category', () => {
		expect(assess(finding)).toMatchObject({ verdict: 'positive', outcome: 'wesentlich' });
		expect(assess({ ...finding, kategorie: 'gering' }).verdict).toBe('conditional');
		expect(assess({ ...finding, kategorie: 'hinweis' }).verdict).toBe('negative');
		expect(assess(finding, 'wirksam').outcome).toBe('wirksam');
	});

	it('asks for evidence, cause, deadline and the audit link', () => {
		const notes = assess({ titel: 'X', kategorie: 'gering', sachverhalt: 's' })
			.notes!.map((n) => n.de)
			.join('\n');
		expect(notes).toContain('objektiven Nachweis');
		expect(notes).toContain('Ursache');
		expect(notes).toContain('Frist');
		expect(notes).toContain('Auditbericht');
	});

	it('sets an action only after the cause and never closes a nonconformity without one', () => {
		expect(
			applyTransition(definition, view({ ...finding, ursache: '' }), 'massnahme')
		).toMatchObject({ error: 'blocked' });
		expect(applyTransition(definition, view(finding), 'massnahme')).toEqual({
			ok: true,
			state: 'massnahme'
		});
		expect(applyTransition(definition, view(finding), 'geschlossen')).toMatchObject({
			error: 'blocked'
		});
		expect(
			applyTransition(definition, view({ ...finding, kategorie: 'positiv' }), 'geschlossen')
		).toEqual({ ok: true, state: 'geschlossen' });
	});

	it('tracks the action deadline, then the effectiveness check', () => {
		expect(engine.deadlines!(view(finding, 'massnahme')).map((d) => [d.kind, d.dueAt])).toEqual([
			['massnahme', '2026-12-15T08:00:00.000Z']
		]);
		expect(
			engine.deadlines!(view({ ...finding, pruefen_am: '2027-06-15' }, 'umgesetzt')).map(
				(d) => d.kind
			)
		).toEqual(['wirksamkeit']);
	});

	it('follows clause 10.2 through similar cases and changes to the system', () => {
		const open = { titel: 'X', kategorie: 'gering', sachverhalt: 'Y', ursache: 'Z' };
		const text = (data: RecordData, state = 'offen') =>
			engine.assess!({ state, data: validateRecord(definition, data).data })!
				.notes!.map((n) => n.de)
				.join('\n');
		expect(text(open)).toContain('Kap. 10.2 lit. b');
		expect(text({ ...open, aehnliche: 'Keine weiteren Fälle' })).not.toContain('10.2 lit. b');
		expect(text(open, 'umgesetzt')).toContain('Kap. 10.2 lit. e');
		expect(text({ ...open, aenderungen: 'Keine' }, 'umgesetzt')).not.toContain('10.2 lit. e');
		expect(text({ titel: 'X', kategorie: 'hinweis', sachverhalt: 'Y' })).not.toContain('10.2');
	});

	it('records a disputed finding and the certification body’s deadline', () => {
		const text = (data: RecordData) =>
			engine.assess!({ state: 'offen', data: validateRecord(definition, data).data })!;
		const disputed = text({
			titel: 'X',
			kategorie: 'gering',
			sachverhalt: 'Y',
			anerkannt: 'strittig'
		});
		expect(disputed.notes!.map((n) => n.de).join()).toContain('Meinungsverschiedenheit');
		const certified = text({
			titel: 'X',
			kategorie: 'wesentlich',
			sachverhalt: 'Y',
			quelle: 'zertifizierung'
		});
		expect(certified.notes!.map((n) => n.de).join()).toContain('90 Tage');
		expect(certified.citations).toContainEqual({ law: 'ISO 17021-1', ref: 'Kap. 9.4.9, 9.4.10' });
	});

	it('flags a repeat nonconformity and asks to analyse the cause afresh', () => {
		const major = assess({ ...finding, wiederholung: 'frueher-1' });
		expect(major.headline.de).toBe('Wiederholte wesentliche Abweichung offen.');
		expect(major.notes!.map((n) => n.de).join()).toContain('Ursache neu analysieren');

		const minor = assess({ ...finding, kategorie: 'gering', wiederholung: 'frueher-1' });
		expect(minor.headline.de).toBe('Wiederholte geringfügige Abweichung offen.');
		expect(minor.notes!.map((n) => n.de).join()).toContain('als wesentlich einzustufen');

		// only nonconformities repeat; the field is hidden for the other gradings
		const hint = assess({ ...finding, kategorie: 'hinweis', wiederholung: 'frueher-1' });
		expect(hint.notes!.map((n) => n.de).join()).not.toContain('Wiederholte');
		expect(assess(finding).headline.de).toBe('Wesentliche Abweichung offen.');
	});

	it('asks where a nonconformity occurred, and for verifiable wording', () => {
		const notes = (data: RecordData) =>
			assess({ ...finding, ...data })
				.notes!.map((n) => n.de)
				.join('\n');
		expect(notes({})).toContain('Festhalten, wo die Abweichung auftrat');
		expect(notes({ ort: 'IT-Betrieb' })).not.toContain('Festhalten, wo die Abweichung auftrat');
		expect(notes({ kategorie: 'positiv' })).not.toContain('Festhalten, wo');
		expect(notes({ sachverhalt: 'Backups werden lückenlos und vorbildlich geführt.' })).toContain(
			'„lückenlos“, „vorbildlich“'
		);
	});
});
