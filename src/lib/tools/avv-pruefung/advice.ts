import type { RecordData } from '../../records/types.js';
import type { AdviceTopic, Locale } from '../_shared/advice.js';
import { gapsTopic } from '../_shared/gap-advice.js';
import { fieldById } from '../../records/validate.js';
import { CLAUSES, definition, isJoint, JOINT_CLAUSES, subProcessors } from './definition.js';

const PROCESSOR =
	'Du berätst Datenschutzbeauftragte bei der Prüfung eines Vertrags zur Auftragsverarbeitung (Art. 28 DSGVO). Du bekommst Pflichtinhalte, die im Vertrag fehlen, und wählst, welche zuerst nachzufordern sind. "schritt" sagt, welche Regelung vom Vertragspartner zu verlangen ist.';
const JOINT =
	'Du berätst Datenschutzbeauftragte bei der Prüfung einer Vereinbarung zwischen gemeinsam Verantwortlichen (Art. 26 DSGVO). Du bekommst Punkte, die in der Vereinbarung fehlen, und wählst, welche zuerst zu regeln sind. "schritt" sagt, was mit dem anderen Verantwortlichen zu vereinbaren ist.';

const FACTS = ['leistung', 'vertragsart', 'sitz', 'besondere_kategorien', 'garantien'];

/** what the contract lacks beside the clauses of Art. 28(3), as the check of the entry counts it */
function around(data: RecordData) {
	const lacks: Record<string, boolean> = {
		einspruch: data.genehmigung === 'allgemein' && data.einspruch !== true,
		gleiche_pflichten: subProcessors(data) && data.gleiche_pflichten === false,
		meldung_pannen: data.meldung_pannen === false
	};
	return Object.keys(lacks)
		.filter((id) => lacks[id])
		.map((id) => ({ id, label: fieldById(definition, id)!.label, status: 'nein' as const }));
}

/** the clauses the contract lacks, for the role of the counterparty */
export const clauseTopic = (data: RecordData, _id: string, locale: Locale): AdviceTopic | null =>
	gapsTopic(
		definition,
		data,
		isJoint(data)
			? { intro: JOINT, points: JOINT_CLAUSES, facts: FACTS }
			: { intro: PROCESSOR, points: [...CLAUSES, ...around(data)], facts: FACTS },
		locale
	);
