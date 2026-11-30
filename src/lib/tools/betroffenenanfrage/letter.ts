import { fill } from '../../organisation/slots.js';
import type { LetterDraft } from '../_shared/letters.js';

const L = (de: string, en: string) => ({ de, en });

/** rights other than access: access has its own letter under Art. 15 when printed */
const others = (rechte: unknown) =>
	Array.isArray(rechte) && rechte.some((right) => right !== 'auskunft');

/**
 * the reply once a request other than access was carried out: which rights,
 * what was done, and whether recipients were told (Art. 19)
 */
export const done: LetterDraft = {
	id: 'erledigt',
	field: 'antwort_text',
	label: L('Antwort: Antrag umgesetzt', 'Reply: request carried out'),
	applies: (data) => !data.ablehnung && others(data.rechte),
	needs: ['rechte', 'massnahmen'],
	facts: ['eingang', 'rechte', 'anliegen', 'massnahmen', 'empfaenger_informiert'],
	brief: `Draft the reply to a data subject whose request under the GDPR has been carried out, from the facts below.
Confirm the date and subject of the request, then say plainly what was done for each right. Mention informing recipients only if the facts say so.
Leave out access (Art. 15): it is answered in a letter of its own.`,
	close: (_data, locale, details) =>
		fill(
			locale === 'en'
				? 'If you have any questions, please contact our data protection officer: {dsb}. You also have the right to lodge a complaint with a data protection supervisory authority (Art. 77 GDPR).'
				: 'Bei Fragen erreichen Sie unsere Datenschutzbeauftragte bzw. unseren Datenschutzbeauftragten unter: {dsb}. Sie haben außerdem das Recht, sich bei einer Datenschutz-Aufsichtsbehörde zu beschweren (Art. 77 DSGVO).',
			details,
			locale
		)
};

/**
 * the refusal: the model explains the reasons recorded; Daily adds the
 * information Art. 12(4) requires word for word, the complaint and the
 * judicial remedy
 */
export const refusal: LetterDraft = {
	id: 'ablehnung',
	field: 'antwort_text',
	label: L('Antwort: Ablehnung', 'Reply: refusal'),
	applies: (data) => !!data.ablehnung,
	needs: ['rechte', 'ablehnung', 'ablehnung_grund'],
	facts: ['eingang', 'rechte', 'anliegen', 'ablehnung', 'ablehnung_grund'],
	brief: `Draft the reply refusing a data subject's request under the GDPR, from the facts below.
Confirm the date and subject of the request, say that it cannot be granted, and explain the recorded reasons factually and politely.
Do not add legal grounds that are not in the facts.`,
	close: (_data, locale, details) =>
		fill(
			locale === 'en'
				? 'You have the right to lodge a complaint with a data protection supervisory authority (Art. 77 GDPR) and to seek a judicial remedy (Art. 79 GDPR) (Art. 12(4) GDPR). For questions, please contact our data protection officer: {dsb}.'
				: 'Sie haben das Recht, sich bei einer Datenschutz-Aufsichtsbehörde zu beschweren (Art. 77 DSGVO) und einen gerichtlichen Rechtsbehelf einzulegen (Art. 79 DSGVO); darauf weisen wir Sie nach Art. 12 Abs. 4 DSGVO hin. Bei Fragen erreichen Sie unsere Datenschutzbeauftragte bzw. unseren Datenschutzbeauftragten unter: {dsb}.',
			details,
			locale
		)
};
