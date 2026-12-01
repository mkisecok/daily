import type { StoredRecord } from '../records/types.js';
import type { LegalBasis, Localized } from '../tools/types.js';

/**
 * gaps between registers: what one register says and another should
 * evidence, such as a processor named in the record of processing without
 * a check of its contract. Each tool rates only its own entries; these
 * checks read across them. Pure, so the start page, the report and the
 * tests agree.
 */

const L = (de: string, en: string): Localized => ({ de, en });

/** the registers the checks read */
export const GAP_TOOLS = [
	'vvt',
	'avv-pruefung',
	'dsfa',
	'tom-katalog',
	'ki-register',
	'schulungsnachweis'
] as const;

export type GapArea = 'datenschutz' | 'ki';

export type Gap = {
	/** stable per gap, for lists */
	id: string;
	area: GapArea;
	/** the entry the gap is about; none for a gap of the whole organisation */
	record: Pick<StoredRecord, 'id' | 'toolSlug' | 'title'> | null;
	text: Localized;
	cite: LegalBasis;
	/** where it is closed: a new entry in `tool`, its `field` pointing to the record */
	fix: { tool: string; field?: string };
};

type Lists = Partial<Record<(typeof GAP_TOOLS)[number], StoredRecord[]>>;

const live = (records: StoredRecord[] | undefined) => (records ?? []).filter((r) => !r.archivedAt);
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);
const said = (value: unknown) => typeof value === 'string' && value.trim() !== '';

/** ids of the records a register links to through `field` */
const linked = (records: StoredRecord[], field: string) =>
	new Set(records.map((r) => r.data[field]).filter((v): v is string => typeof v === 'string'));

export function registerGaps(lists: Lists): Gap[] {
	const vvt = live(lists.vvt);
	const contracts = live(lists['avv-pruefung']);
	// one register holds both: processor contracts and joint controller arrangements
	const avv = linked(
		contracts.filter((r) => r.data.beziehung !== 'gemeinsam'),
		'vvt'
	);
	const joint = linked(
		contracts.filter((r) => r.data.beziehung === 'gemeinsam'),
		'vvt'
	);
	const dsfa = linked(live(lists.dsfa), 'vvt');
	const tom = linked(live(lists['tom-katalog']), 'vvt');
	const gaps: Gap[] = [];

	for (const record of vvt) {
		const ref = { id: record.id, toolSlug: record.toolSlug, title: record.title };
		// a processor keeps its own record under Art. 30(2); its clients check the contract
		const controller = record.data.rolle !== 'auftragsverarbeiter';
		if (
			controller &&
			list(record.data.empfaenger).includes('auftragsverarbeiter') &&
			!avv.has(record.id)
		) {
			gaps.push({
				id: `avv:${record.id}`,
				area: 'datenschutz',
				record: ref,
				text: L(
					'Auftragsverarbeiter als Empfänger, aber keine AVV-Prüfung verknüpft: der Vertrag nach Art. 28 Abs. 3 ist nicht belegt.',
					'Processors among the recipients, but no processor contract check linked: the contract under Art. 28(3) is not evidenced.'
				),
				cite: { law: 'DSGVO', ref: 'Art. 28 Abs. 3' },
				fix: { tool: 'avv-pruefung', field: 'vvt' }
			});
		}
		if (record.data.rolle === 'gemeinsam' && !joint.has(record.id)) {
			gaps.push({
				id: `art26:${record.id}`,
				area: 'datenschutz',
				record: ref,
				text: L(
					'Gemeinsame Verantwortung vermerkt, aber keine Vereinbarung nach Art. 26 geprüft: in der AVV-Prüfung als „Gemeinsam Verantwortlicher“ anlegen.',
					'Joint control noted, but no arrangement under Art. 26 checked: add it in the processor contract check as a “joint controller”.'
				),
				cite: { law: 'DSGVO', ref: 'Art. 26 Abs. 1' },
				fix: { tool: 'avv-pruefung', field: 'vvt' }
			});
		}
		if (
			['erforderlich', 'durchgefuehrt'].includes(String(record.data.dsfa)) &&
			!dsfa.has(record.id)
		) {
			gaps.push({
				id: `dsfa:${record.id}`,
				area: 'datenschutz',
				record: ref,
				text:
					record.data.dsfa === 'durchgefuehrt'
						? L(
								'Die DSFA ist als durchgeführt vermerkt, aber keine DSFA ist verknüpft.',
								'The DPIA is marked as carried out, but no DPIA is linked.'
							)
						: L(
								'Eine DSFA ist erforderlich, aber keine ist angelegt; sie ist vor Beginn der Verarbeitung durchzuführen.',
								'A DPIA is required, but none has been started; it must be carried out before the processing begins.'
							),
				cite: { law: 'DSGVO', ref: 'Art. 35 Abs. 1' },
				fix: { tool: 'dsfa', field: 'vvt' }
			});
		}
		if (!said(record.data.tom) && !tom.has(record.id)) {
			gaps.push({
				id: `tom:${record.id}`,
				area: 'datenschutz',
				record: ref,
				text: L(
					'Keine technischen und organisatorischen Maßnahmen: weder im Eintrag beschrieben noch ein TOM-Eintrag verknüpft.',
					'No technical and organisational measures: neither described in the entry nor a TOM entry linked.'
				),
				cite: { law: 'DSGVO', ref: 'Art. 30 Abs. 1 lit. g' },
				fix: { tool: 'tom-katalog', field: 'vvt' }
			});
		}
	}

	// AI literacy is owed by everyone who uses AI systems, since 2 February 2025
	const ai = live(lists['ki-register']);
	const trained = live(lists.schulungsnachweis).some((r) => list(r.data.themen).includes('ki'));
	if (ai.length > 0 && !trained) {
		gaps.push({
			id: 'ki-kompetenz',
			area: 'ki',
			record: null,
			text: L(
				`${ai.length === 1 ? 'Ein KI-System ist' : `${ai.length} KI-Systeme sind`} im KI-Register, aber keine Schulung zum Umgang mit KI ist nachgewiesen.`,
				`${ai.length === 1 ? 'One AI system is' : `${ai.length} AI systems are`} in the AI register, but no training on using AI is evidenced.`
			),
			cite: { law: 'KI-VO', ref: 'Art. 4' },
			fix: { tool: 'schulungsnachweis' }
		});
	}
	return gaps;
}
