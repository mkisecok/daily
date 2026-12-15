import type { RecordView } from '../../records/types.js';
import { GOALS } from '../tom-katalog/definition.js';
import type { Localized } from '../types.js';
import { riskLevel, RISKS, type Rating, type RiskLevel } from './definition.js';
import type { SdmGoal } from './threats.js';

/**
 * how far a measure moves a risk on the DSK matrix: most make the harm less
 * likely (`w`), a few make it smaller because less or less sensitive data is
 * affected (`s`). A weight of 1 is one step, 0.5 half a step, 0.25 a
 * quarter; steps round down, so basic hygiene alone does not move a risk
 * (DSK Kurzpapier Nr. 18; SDM V3.1, D3.1).
 */
export type Effect = { axis: 'w' | 's'; weight: 1 | 0.5 | 0.25 };

const w = (weight: Effect['weight']): Effect => ({ axis: 'w', weight });
const s = (weight: Effect['weight']): Effect => ({ axis: 's', weight });

/**
 * the effect of each measure of the TOM catalogue on the risk of its own
 * goal, keyed `goal:measure`. Measures listed under another goal also count
 * where they help, such as pseudonymisation against disclosure.
 */
const EFFECTS: Partial<Record<SdmGoal, Record<string, Effect>>> = {
	vertraulichkeit: {
		'vertraulichkeit:zutritt': w(0.25),
		'vertraulichkeit:authentisierung': w(0.25),
		'vertraulichkeit:mfa': w(1),
		'vertraulichkeit:rollen': w(1),
		'vertraulichkeit:transport': w(0.5),
		'vertraulichkeit:ruhe': w(0.5),
		'vertraulichkeit:verpflichtung': w(0.25),
		'vertraulichkeit:bildschirmsperre': w(0.25),
		'vertraulichkeit:admin': w(0.5),
		'vertraulichkeit:netz': w(0.5),
		'vertraulichkeit:fernzugriff': w(0.25),
		'vertraulichkeit:endgeraete': w(0.5),
		'vertraulichkeit:rechtepruefung': w(0.5),
		'vertraulichkeit:austritt': w(0.25),
		'vertraulichkeit:entsorgung': w(0.25),
		'datenminimierung:pseudonymisierung': s(1)
	},
	integritaet: {
		'integritaet:protokoll': w(0.5),
		'integritaet:pruefsummen': w(0.5),
		'integritaet:vier_augen': w(1),
		'integritaet:schreibschutz': w(0.5),
		'integritaet:schadsoftware': w(0.5),
		'integritaet:plausibilitaet': w(0.5),
		'integritaet:aenderungen': w(0.5),
		'intervenierbarkeit:korrektur': s(0.5)
	},
	verfuegbarkeit: {
		'verfuegbarkeit:backup': w(0.5),
		'verfuegbarkeit:wiederherstellung': w(1),
		'verfuegbarkeit:redundanz': w(0.5),
		'verfuegbarkeit:notfall': s(0.5),
		'verfuegbarkeit:patches': w(0.5),
		'verfuegbarkeit:offline_backup': s(1),
		'verfuegbarkeit:physisch': w(0.25),
		'verfuegbarkeit:monitoring': w(0.25),
		'verfuegbarkeit:kapazitaet': w(0.25),
		'verfuegbarkeit:ueberlast': w(0.25)
	},
	datenminimierung: {
		'datenminimierung:loeschroutinen': w(1),
		'datenminimierung:voreinstellungen': w(1),
		'datenminimierung:pseudonymisierung': s(1),
		'datenminimierung:anonymisierung': s(1),
		'datenminimierung:loeschkonzept': w(0.5)
	},
	nichtverkettung: {
		'nichtverkettung:zwecktrennung': w(1),
		'nichtverkettung:mandantentrennung': w(1),
		'nichtverkettung:zugriffsbeschraenkung': w(0.5),
		'datenminimierung:pseudonymisierung': s(1),
		'datenminimierung:anonymisierung': s(1)
	},
	transparenz: {
		'transparenz:dokumentation': w(0.5),
		'transparenz:auswertung': w(0.5),
		'transparenz:informationen': w(1),
		'transparenz:auftragsverarbeiter': w(0.5)
	},
	intervenierbarkeit: {
		'intervenierbarkeit:betroffenenprozess': w(1),
		'intervenierbarkeit:korrektur': w(0.5),
		'intervenierbarkeit:abschaltung': s(0.5),
		'intervenierbarkeit:export': w(0.25),
		'intervenierbarkeit:einwilligung': w(0.5)
	}
};

export type Treatment = {
	/** `goal:measure`, unique across the catalogue */
	key: string;
	/** the goal of the TOM catalogue the measure is listed under */
	goal: SdmGoal;
	label: Localized;
	effect: Effect;
	/** the linked TOM entry records it as in place */
	inPlace: boolean;
};

function labelOf(key: string): Localized | null {
	const [goal, value] = key.split(':');
	const section = GOALS.find((g) => g.id === goal);
	const field = section?.fields.find((f) => f.id === `${goal}_massnahmen`);
	if (field?.type !== 'multiselect') return null;
	return field.options.find((o) => o.value === value)?.label ?? null;
}

function chosenIn(tom: RecordView | null, key: string): boolean {
	if (!tom) return false;
	const [goal, value] = key.split(':');
	const chosen = tom.data[`${goal}_massnahmen`];
	return Array.isArray(chosen) && chosen.includes(value);
}

/**
 * the measures that lower the risk of a goal, strongest first, those
 * already in the linked TOM entry marked
 */
export function treatmentsFor(goal: SdmGoal, tom: RecordView | null): Treatment[] {
	return Object.entries(EFFECTS[goal] ?? {})
		.flatMap(([key, effect]) => {
			const label = labelOf(key);
			return label
				? [
						{
							key,
							goal: key.split(':')[0] as SdmGoal,
							label,
							effect,
							inPlace: chosenIn(tom, key)
						}
					]
				: [];
		})
		.sort(
			(a, b) =>
				Number(b.effect.axis === 's') - Number(a.effect.axis === 's') ||
				b.effect.weight - a.effect.weight
		);
}

/** where a rating lands with the chosen measures; never below the lowest step */
export function simulate(initial: Rating, treatments: Treatment[], chosen: Set<string>): Rating {
	let dw = 0;
	let ds = 0;
	for (const t of treatments) {
		if (!chosen.has(t.key)) continue;
		if (t.effect.axis === 'w') dw += t.effect.weight;
		else ds += t.effect.weight;
	}
	return {
		likelihood: Math.max(1, initial.likelihood - Math.floor(dw)),
		severity: Math.max(1, initial.severity - Math.floor(ds))
	};
}

const ORDER: Record<RiskLevel, number> = { gering: 0, risiko: 1, hoch: 2 };
const levelOf = (rating: Rating) => riskLevel(rating.likelihood, rating.severity);

/** the largest search: 2^MAX_OPEN sets of measures not yet in place */
const MAX_OPEN = 16;

/**
 * the fewest measures beyond those in place that take the risk one band
 * down (high to risk, risk to low), stronger ones preferred when as few
 * will do; null when the catalogue cannot get it there
 */
export function shortestPath(initial: Rating, treatments: Treatment[]): Set<string> | null {
	const level = levelOf(initial);
	if (level === 'gering') return null;
	const target = ORDER[level] - 1;
	const base = treatments.filter((t) => t.inPlace).map((t) => t.key);
	const open = treatments.filter((t) => !t.inPlace).slice(0, MAX_OPEN);
	let best: { set: Set<string>; size: number; weight: number } | null = null;
	for (let mask = 0; mask < 1 << open.length; mask++) {
		const picked = open.filter((_, i) => mask & (1 << i));
		if (best && picked.length > best.size) continue;
		const set = new Set([...base, ...picked.map((t) => t.key)]);
		if (ORDER[levelOf(simulate(initial, treatments, set))] > target) continue;
		const weight = picked.reduce((sum, t) => sum + t.effect.weight, 0);
		if (!best || picked.length < best.size || weight > best.weight) {
			best = { set, size: picked.length, weight };
		}
	}
	return best?.set ?? null;
}

/**
 * the risk's fields after taking the measures over: the new measures added
 * to its text, one per line, and the rating after measures
 */
export function applyTreatment(
	record: RecordView,
	riskId: string,
	treatments: Treatment[],
	chosen: Set<string>,
	residual: Rating,
	locale: 'de' | 'en'
): Record<string, unknown> {
	const field = `${riskId}_massnahmen`;
	const current = typeof record.data[field] === 'string' ? (record.data[field] as string) : '';
	const added = treatments
		.filter((t) => chosen.has(t.key))
		.map((t) => t.label[locale])
		.filter((label) => !current.toLowerCase().includes(label.toLowerCase()));
	const text = [current.trimEnd(), ...added.map((label) => `- ${label}`)]
		.filter(Boolean)
		.join('\n');
	return {
		[field]: text,
		[`${riskId}_rw`]: String(residual.likelihood),
		[`${riskId}_rs`]: String(residual.severity)
	};
}

/** the risk section of an id, for its goal and title */
export const riskSection = (id: string) => RISKS.find((risk) => risk.id === id);
