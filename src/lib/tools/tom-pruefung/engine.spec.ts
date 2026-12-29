import { describe, expect, it } from 'vitest';
import type { CellObject, Row } from 'write-excel-file/browser';
import { shownLabel } from '../../records/checks.js';
import type { RecordData } from '../../records/types.js';
import { allFields, fieldById } from '../../records/validate.js';
import { definition, ownId, ownTextId, questionId, SECTIONS } from './definition.js';
import { engine } from './engine.js';
import { tomWorkbook } from './excel.js';
import { GROUPS_EN, HELP_EN, QUESTIONS_EN } from './questions.en.js';
import { groupStats, items, review, sectionStats, tally, target, withMet } from './model.js';

const record = (data: RecordData) => ({ state: null, data });
const assess = (data: RecordData) => engine.assess!(record(data))!;
const values = (rows: Row[]) => rows.map((row) => row.map((c) => (c as CellObject | null)?.value));

describe('TOM-Prüfung: questions', () => {
	const questions = SECTIONS.flatMap((s) => s.groups.flatMap((g) => g.questions));

	it('takes the nine worksheets of the source with 300 questions', () => {
		expect(SECTIONS.map((s) => s.id)).toEqual([
			'01',
			'02',
			'03',
			'04',
			'05',
			'06',
			'07',
			'08',
			'09'
		]);
		expect(questions).toHaveLength(300);
	});

	it('reads every question, sub-area and lead-in in English too', () => {
		const groups = SECTIONS.flatMap((s) => s.groups);
		const helps = new Set(questions.flatMap((q) => (q.help ? [q.help] : [])));
		expect(questions.filter((q) => !QUESTIONS_EN[q.ref]).map((q) => q.ref)).toEqual([]);
		expect(groups.filter((g) => !GROUPS_EN[g.ref]).map((g) => g.ref)).toEqual([]);
		expect([...helps].filter((h) => !HELP_EN[h])).toEqual([]);
		// nothing left over that no question uses
		expect(Object.keys(QUESTIONS_EN)).toHaveLength(questions.length);
		const field = fieldById(definition, 'q_101_1');
		expect(field?.label).toEqual({
			de: '101.1 Wurde ein DSB bestellt?',
			en: '101.1 Has a data protection officer (DPO) been appointed?'
		});
	});

	it('gives every question a stable, unique field', () => {
		const ids = allFields(definition).map((f) => f.id);
		expect(new Set(ids).size).toBe(ids.length);
		expect(fieldById(definition, 'q_101_1')?.type).toBe('check');
		expect(fieldById(definition, questionId('102.23.4'))?.type).toBe('check');
	});

	it('updates outdated references and marks the change', () => {
		const text = questions.map((q) => q.text).join('\n');
		expect(text).not.toMatch(/§ 17 UWG|§ 88 TKG|Test&Übung|Privacy-Shield|Verfahrensverzeichnis/);
		const changed = questions.filter((q) => q.changed);
		expect(changed.length).toBeGreaterThan(5);
		expect(changed.map((q) => q.ref)).toContain('102.23.4');
	});

	it('opens each numbered sub-area with a heading', () => {
		expect(fieldById(definition, 'q_101_1')?.heading?.de).toMatch(/^101 Allgemeine Anforderungen/);
		expect(fieldById(definition, 'q_101_2')?.heading).toBeUndefined();
	});
});

describe('TOM-Prüfung: own questions', () => {
	const text = ownTextId('01', 1);
	const answer = ownId('01', 1);

	it('shows the next slot once the one before is written', () => {
		const second = fieldById(definition, ownTextId('01', 2))!;
		expect(second.when!({})).toBe(false);
		expect(second.when!({ [text]: 'Fernwartung nur nach Freigabe?' })).toBe(true);
	});

	it('asks the answer in the user’s wording', () => {
		const field = fieldById(definition, answer)!;
		expect(field.when!({})).toBe(false);
		expect(shownLabel(field, { [text]: 'Fernwartung nur nach Freigabe?' }).de).toBe(
			'Fernwartung nur nach Freigabe?'
		);
	});

	it('counts in the evaluation like a source question', () => {
		const data = { [text]: 'Fernwartung nur nach Freigabe?', [answer]: 'nein' };
		const own = items(SECTIONS[0], data).filter((item) => item.own);
		expect(own).toEqual([expect.objectContaining({ ref: '01-E1', answer: 'nein' })]);
		expect(sectionStats(data)[0].tally.nein).toBe(1);
		expect(groupStats(data).some((group) => group.ref === '01-E')).toBe(true);
	});

	it('leaves an unwritten slot out', () => {
		expect(items(SECTIONS[0], { [answer]: 'ja' }).some((item) => item.own)).toBe(false);
	});
});

describe('TOM-Prüfung: evaluation', () => {
	it('rates yes against yes, partly and no, leaving out not applicable and open', () => {
		const data = {
			q_101_1: 'ja',
			q_101_2: 'ja',
			q_101_3: 'teilweise',
			q_101_4: 'nein',
			q_101_5: 'entfaellt'
		};
		const count = tally(items(SECTIONS[0], data));
		expect(count).toMatchObject({
			ja: 2,
			teilweise: 1,
			nein: 1,
			entfaellt: 1,
			rated: 4,
			rate: 0.5
		});
		expect(count.offen).toBe(count.total - 5);
	});

	it('uses 80 % as the target unless one is set', () => {
		expect(target({})).toBe(80);
		expect(target({ ziel: 90 })).toBe(90);
	});

	it('stays open while nothing is rated', () => {
		expect(assess({ auftragnehmer: 'RZ' })).toMatchObject({
			verdict: 'conditional',
			outcome: 'offen'
		});
	});

	it('lists every gap and the sections below the target', () => {
		const result = assess({ q_101_1: 'ja', q_101_2: 'nein', q_101_2_notiz: 'nicht festgestellt' });
		expect(result).toMatchObject({ verdict: 'positive', outcome: 'luecken' });
		expect(result.reasons.map((r) => r.text.de)).toEqual([
			expect.stringMatching(/^101\.2 .* – nicht festgestellt$/)
		]);
		expect(result.notes?.map((n) => n.de).join(' ')).toMatch(
			/Unter dem Ziel: 01 Organisatorische Fragen 50 %/
		);
	});

	it('asks for the implementation of questions met without it', () => {
		const result = assess({ q_101_1: 'ja' });
		expect(result.notes?.map((n) => n.de).join(' ')).toMatch(/Bei 1 erfüllten/);
	});

	it('is met only when every question is answered and none is a gap', () => {
		const data: Record<string, string> = {};
		for (const field of allFields(definition)) {
			if (field.type === 'check' && !field.labelFrom) {
				data[field.id] = 'ja';
				data[`${field.id}_notiz`] = 'Nachweis';
			}
		}
		expect(assess(data)).toMatchObject({ verdict: 'negative', outcome: 'erfuellt' });
	});

	it('turns gaps with a due date and the next review into deadlines', () => {
		const list = engine.deadlines!(
			record({ q_101_2: 'teilweise', q_101_2_frist: '2027-03-31', naechste_pruefung: '2027-12-01' })
		);
		expect(list.map((d) => d.kind)).toEqual(['luecke-q_101_2', 'naechste-pruefung']);
	});

	it('rates the example', () => {
		expect(assess(definition.example!).outcome).toBe('luecken');
	});
});

describe('TOM-Prüfung: Excel workbook', () => {
	const data = {
		auftragnehmer: 'Beispiel RZ',
		q_101_1: 'ja',
		q_101_1_notiz: 'Bestellung liegt vor',
		q_101_2: 'nein',
		[ownTextId('01', 1)]: 'Fernwartung nur nach Freigabe?',
		[ownId('01', 1)]: 'teilweise',
		s01_empfehlung: 'Schulung nachholen'
	};
	const { sheets, charts } = tomWorkbook(record(data), 'de');

	it('has the dashboard, evaluation, heatmap, follow-up, one sheet per section and the licence', () => {
		expect(sheets).toHaveLength(14);
		expect(sheets.map((sheet) => sheet.sheet).slice(0, 4)).toEqual([
			'Dashboard',
			'Auswertung',
			'Heatmap',
			'Rückfragen'
		]);
		expect(sheets.at(-1)!.sheet).toBe('Quelle und Lizenz');
		for (const sheet of sheets) expect(sheet.sheet!.length).toBeLessThanOrEqual(31);
	});

	it('lists every question of a section with answer and evidence, own ones included', () => {
		const rows = values(sheets[4].data);
		expect(rows.find((row) => row[0] === '101.1')).toEqual(
			expect.arrayContaining(['Ja', 'Bestellung liegt vor'])
		);
		expect(rows.find((row) => row[0] === '01-E1')).toEqual(
			expect.arrayContaining(['Fernwartung nur nach Freigabe?', 'Teilweise', 'Eigene Frage'])
		);
		expect(rows.flat()).toContain('Schulung nachholen');
	});

	it('draws a radar and an answer ring from the dashboard cells', () => {
		expect(charts.map((chart) => chart.kind)).toEqual(['radar', 'doughnut']);
		const radar = charts[0] as Extract<(typeof charts)[0], { kind: 'radar' }>;
		expect(radar.categories.values).toHaveLength(9);
		expect(radar.series.at(-1)!.values.values[0]).toBeCloseTo(1 / 3);
		expect(radar.series.at(-1)!.values.ref).toMatch(/^'Dashboard'!\$C\$\d+:\$C\$\d+$/);
	});

	it('asks the contractor about every partly, no and open answer', () => {
		const rows = values(sheets[3].data);
		expect(rows.find((row) => row[1] === '101.2')).toEqual(expect.arrayContaining(['Nein']));
		expect(rows.find((row) => row[1] === '101.1')).toBeUndefined();
	});

	it('names the source, the licence and the changes', () => {
		const text = values(sheets.at(-1)!.data).flat().join(' ');
		expect(text).toMatch(/GMDS/);
		expect(text).toMatch(/CC BY-SA 4\.0/);
		expect(text).toMatch(/Geändert/);
	});

	it('shows the fulfilment per section as a percentage', () => {
		const row = sheets[1].data.find((r) => (r[0] as CellObject | null)?.value === '01')!;
		expect((row.at(-1) as CellObject).value).toBeCloseTo(1 / 3);
	});
});

describe('TOM-Prüfung: ticked recommendations', () => {
	const stored = review(definition.example!);
	const find = (sections: typeof stored, id: string) =>
		sections.find(({ section }) => section.id === id)!;

	it('counts them as met in their section and sub-area only', () => {
		const before = find(stored, '03');
		const after = find(withMet(stored, ['301.3']), '03');
		expect(after.tally).toMatchObject({
			ja: before.tally.ja + 1,
			nein: before.tally.nein - 1,
			rated: before.tally.rated
		});
		expect(after.areas.find(({ ref }) => ref === '301')!.tally.ja).toBe(
			before.areas.find(({ ref }) => ref === '301')!.tally.ja + 1
		);
		expect(find(withMet(stored, ['301.3']), '01')).toEqual(find(stored, '01'));
	});

	it('leaves the saved review untouched', () => {
		withMet(stored, ['301.3']);
		expect(stored).toEqual(review(definition.example!));
		expect(withMet(stored, [])).toEqual(stored);
	});
});
