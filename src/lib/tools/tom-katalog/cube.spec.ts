import { describe, expect, it } from 'vitest';
import type { RecordData } from '../../records/types.js';
import { validateRecord } from '../../records/validate.js';
import {
	buildCube,
	cell,
	columns,
	defaultAxis,
	REQUIREMENTS,
	usesCube,
	worst,
	ZIELE
} from './cube.js';
import { definition, GOALS } from './definition.js';
import { engine } from './engine.js';
import { priorities, progress } from './focus.js';

const view = (data: RecordData) => ({ state: null, data: validateRecord(definition, data).data });

/** every goal in place on every level */
const allMet: RecordData = Object.fromEntries(
	ZIELE.flatMap((z) => ['e1', 'e2', 'e3'].map((l) => [`${z.id}_${l}`, 'umgesetzt']))
);
const base: RecordData = {
	system: 'Bewerberportal',
	schutzbedarf: 'normal',
	vorgaenge: ['sn', 'aw', 'bn', 'bt', 'bs'],
	...allMet
};
const notes = (data: RecordData) => engine.assess!(view(data))!.notes!.map((n) => n.de);

describe('SDM cube: model', () => {
	it('has three axes of 9 operations (or 4 phases), 3 levels and 7 goals', () => {
		expect(columns('vorgaenge').map((c) => c.code)).toEqual([
			'Sn',
			'Ab',
			'Aw',
			'Ba',
			'Bn',
			'Bt',
			'Zf',
			'Es',
			'Bs'
		]);
		expect(columns('phasen').every((c) => c.code === undefined)).toBe(true);
		expect(columns('phasen').map((c) => [c.id, c.vorgaenge])).toEqual([
			['kollektion', ['sn']],
			['bereithaltung', ['ab', 'aw']],
			['nutzung', ['ba', 'bn', 'bt', 'zf', 'es']],
			['beseitigung', ['bs']]
		]);
		expect(ZIELE.map((z) => z.id)).toEqual(Object.keys(REQUIREMENTS));
	});

	it('names the goals as the TOM catalogue does, in its order', () => {
		expect(ZIELE.map((z) => [z.id, z.title])).toEqual(GOALS.map((g) => [g.id, g.title]));
	});

	it('lets the worse status win', () => {
		expect(worst(['umgesetzt', 'teilweise', 'entfaellt'])).toBe('teilweise');
		expect(worst(['offen', 'luecke'])).toBe('luecke');
		expect(worst([])).toBe('entfaellt');
	});

	it('judges a cell by operation, level and goal', () => {
		const record = view({
			...base,
			transparenz_e2: 'teilweise',
			transparenz_e3: 'entfaellt',
			transparenz_luecken: ['bt']
		});
		expect(cell(record, 'ab', 'e1', 'transparenz')).toBe('entfaellt');
		expect(cell(record, 'sn', 'e2', 'transparenz')).toBe('teilweise');
		expect(cell(record, 'sn', 'e3', 'transparenz')).toBe('entfaellt');
		// a gap recorded for an operation marks only the levels not rated as in place
		expect(cell(record, 'bt', 'e1', 'transparenz')).toBe('umgesetzt');
		expect(cell(record, 'bt', 'e2', 'transparenz')).toBe('luecke');
		expect(cell(record, 'bt', 'e3', 'transparenz')).toBe('entfaellt');
		expect(cell(record, 'sn', 'e1', 'vertraulichkeit')).toBe('umgesetzt');
	});

	it('folds the cube into its three faces', () => {
		const record = view({ ...base, transparenz_e2: 'teilweise', transparenz_luecken: ['bt'] });
		const cube = buildCube(record, 'phasen');
		const t = ZIELE.findIndex((z) => z.id === 'transparenz');
		// top: operations × goals, the use phase carries the disclosure gap
		expect(cube.top[t]).toEqual(['teilweise', 'teilweise', 'luecke', 'teilweise']);
		expect(cube.top[0]).toEqual(['umgesetzt', 'umgesetzt', 'umgesetzt', 'umgesetzt']);
		// side: levels × goals as assessed
		expect(cube.side[t]).toEqual(['umgesetzt', 'teilweise', 'umgesetzt']);
		// front: operations × levels over all goals, or for the chosen goal
		expect(cube.front[0]).toEqual(['umgesetzt', 'umgesetzt', 'umgesetzt', 'umgesetzt']);
		expect(cube.front[1]).toEqual(['teilweise', 'teilweise', 'luecke', 'teilweise']);
		expect(buildCube(record, 'phasen', 'vertraulichkeit').front[1]).toEqual([
			'umgesetzt',
			'umgesetzt',
			'umgesetzt',
			'umgesetzt'
		]);
		// 5 of 9 operations apply: 5 × 3 × 7 cells
		expect(cube.counts.entfaellt).toBe(4 * 3 * 7);
		// one recorded gap, on the one level not yet in place
		expect(cube.counts.luecke).toBe(1);
	});

	it('marks a phase without any chosen operation as not relevant', () => {
		const cube = buildCube(view({ ...base, vorgaenge: ['sn'] }), 'phasen');
		expect(cube.front[0]).toEqual(['umgesetzt', 'entfaellt', 'entfaellt', 'entfaellt']);
	});

	it('takes the nine groups for a high protection requirement and the phases otherwise', () => {
		expect(defaultAxis(view({ schutzbedarf: 'hoch' }))).toBe('vorgaenge');
		expect(defaultAxis(view({ schutzbedarf: 'sehr_hoch' }))).toBe('vorgaenge');
		expect(defaultAxis(view({ schutzbedarf: 'normal' }))).toBe('phasen');
	});

	it('is used once an operation is chosen or a level rated', () => {
		expect(usesCube(view({ system: 'CRM', schutzbedarf: 'normal' }))).toBe(false);
		expect(usesCube(view({ vorgaenge: ['sn'] }))).toBe(true);
		expect(usesCube(view({ integritaet_e2: 'luecke' }))).toBe(true);
	});
});

describe('SDM cube: in the TOM assessment', () => {
	it('adds nothing while the cube is not used', () => {
		const without = notes({ system: 'CRM', schutzbedarf: 'normal' });
		expect(without.some((n) => n.includes('SDM-Würfel'))).toBe(false);
		expect(notes(base).some((n) => n.includes('SDM-Würfel'))).toBe(false);
	});

	it('names gaps on a level and for an operation in one point', () => {
		const result = notes({
			...base,
			transparenz_e2: 'luecke',
			intervenierbarkeit_e3: 'teilweise',
			intervenierbarkeit_luecken: ['bs', 'zf']
		});
		// a gap for an operation the processing does not perform counts nowhere but its own note
		expect(result).toContain(
			'Lücken im SDM-Würfel: Transparenz auf Ebene 2 (Fachapplikation), Intervenierbarkeit beim Beseitigen (Bs).'
		);
		expect(result).toContain(
			'Intervenierbarkeit: Lücke bei Zusammenführen (Zf) eingetragen, aber der Vorgang ist nicht ausgewählt; den Vorgang ergänzen oder die Lücke streichen.'
		);
	});

	it('reports no gap for a goal whose levels are all not relevant, like the cube', () => {
		const record = {
			...base,
			nichtverkettung_e1: 'entfaellt',
			nichtverkettung_e2: 'entfaellt',
			nichtverkettung_e3: 'entfaellt',
			nichtverkettung_luecken: ['bt']
		};
		expect(notes(record).some((n) => n.startsWith('Lücken im SDM-Würfel'))).toBe(false);
		const n = ZIELE.findIndex((z) => z.id === 'nichtverkettung');
		expect(buildCube(view(record), 'vorgaenge').top[n].every((s) => s === 'entfaellt')).toBe(true);
	});

	it('names levels not yet rated and asks for the operations', () => {
		expect(notes({ ...base, datenminimierung_e3: '' })).toContain(
			'Im SDM-Würfel noch nicht bewertet: Datenminimierung auf Ebene 3 (Infrastruktur).'
		);
		expect(
			notes({ ...base, vorgaenge: [] }).some((n) =>
				n.startsWith('Die Vorgänge der Verarbeitung auswählen')
			)
		).toBe(true);
	});

	it('never turns a self-rated gap into a defect under Art. 32', () => {
		const result = engine.assess!(view({ ...base, transparenz_e2: 'luecke' }))!;
		expect(result.reasons.some((r) => r.text.de.includes('Transparenz'))).toBe(false);
	});
});

describe('SDM cube: what to fix first', () => {
	it('ranks goals by their weakest level, and weighs the operations that lean on them', () => {
		const record = view({ ...base, transparenz_e2: 'luecke', datenminimierung_e1: 'teilweise' });
		const [first, second] = priorities(record);
		expect(first.goal).toBe('transparenz');
		expect(first.levels).toEqual([{ level: 'e2', status: 'luecke' }]);
		// a gap 10, disclosing (Bt) leans on transparency 3
		expect(first.score).toBe(13);
		expect(first.why[0].de).toContain('stellt Daten bereit');
		// partly 4, the business process 2, storing and erasing lean on minimisation 3
		expect([second.goal, second.score]).toEqual(['datenminimierung', 9]);
		expect(priorities(view(base))).toEqual([]);
	});

	it('lists every weak level of a goal once, the most pressing first', () => {
		const record = view({
			...base,
			datenminimierung_e1: 'teilweise',
			datenminimierung_e2: 'luecke',
			datenminimierung_e3: 'teilweise'
		});
		const [first] = priorities(record);
		expect(first.levels.map((l) => l.level)).toEqual(['e2', 'e1', 'e3']);
		// the gap 10, two more weak levels 2, storing and erasing 3
		expect(first.score).toBe(15);
		expect(first.why).toHaveLength(2);
	});

	it('counts recorded gaps and a high protection requirement', () => {
		const record = view({
			...base,
			schutzbedarf: 'hoch',
			integritaet_e3: 'luecke',
			integritaet_luecken: ['aw', 'bn']
		});
		const [first] = priorities(record);
		expect(first.score).toBe((10 + 2) * 1.5);
		expect(first.why.at(-1)!.de).toBe('Lücke eingetragen bei Aufbewahren (Aw), Benutzen (Bn).');
	});

	it('counts the ratings given', () => {
		expect(progress(view(base))).toEqual({ rated: 21, total: 21 });
		expect(progress(view({ ...base, transparenz_e1: '', transparenz_e2: '' }))).toEqual({
			rated: 19,
			total: 21
		});
	});
});
