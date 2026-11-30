import { fill } from '../../organisation/slots.js';
import type { LetterDraft } from '../_shared/letters.js';

const L = (de: string, en: string) => ({ de, en });

/**
 * the communication to data subjects under Art. 34: the model explains in
 * plain language what happened, what it can mean for them and what was done
 * (Art. 34(2) with 33(3)(a), (c), (d)); Daily adds the contact (lit. b) and
 * what the reader can do to ask.
 */
export const notice: LetterDraft = {
	id: 'benachrichtigung',
	field: 'benachrichtigung_text',
	label: L('Benachrichtigung der Betroffenen', 'Communication to data subjects'),
	applies: (data) => data.risiko === 'hoch' && !data.ausnahme,
	needs: ['beschreibung', 'folgen', 'massnahmen'],
	facts: [
		'kenntnis',
		'beschreibung',
		'art',
		'datenkategorien',
		'gruppen',
		'verschluesselt',
		'folgen',
		'massnahmen'
	],
	brief: `Draft the communication of a personal data breach to the people affected (Art. 34 GDPR), from the facts below.
In three short paragraphs: what happened and which of their data was concerned; what this can mean for them; what the organisation has done and what the reader can do to protect themselves (only if the facts name it).
Honest and calm: neither play the breach down nor alarm.`,
	close: (_data, locale, details) =>
		fill(
			locale === 'en'
				? 'If you have questions, please contact our data protection officer: {dsb}.'
				: 'Bei Fragen wenden Sie sich bitte an unsere Datenschutzbeauftragte bzw. unseren Datenschutzbeauftragten: {dsb}.',
			details,
			locale
		)
};
