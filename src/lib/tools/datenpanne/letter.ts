import { fill } from '../../organisation/slots.js';
import type { LetterDraft } from '../_shared/letters.js';

const L = (de: string, en: string) => ({ de, en });

/** what the breach can mean for the people, the third of the contents of Art. 33(3) */
export const consequences: LetterDraft = {
	id: 'folgen',
	field: 'folgen',
	label: L('Wahrscheinliche Folgen für die Betroffenen', 'Likely consequences for data subjects'),
	applies: (data) => typeof data.folgen !== 'string' || data.folgen.trim() === '',
	needs: ['beschreibung', 'datenkategorien'],
	facts: [
		'beschreibung',
		'art',
		'datenkategorien',
		'anzahl_betroffene',
		'gruppen',
		'verschluesselt',
		'massnahmen'
	],
	brief: `Describe the likely consequences of a personal data breach for the people affected (Art. 33(3)(c) GDPR), from the facts below.
Name only harm that these kinds of data make possible in this incident, such as identity theft, fraud, phishing, discrimination, damage to reputation or not having the data when it is needed, and say through what it could come about. Take the measures already taken into account.
One paragraph of two to four sentences. Do not rate the risk, and do not say whether the authority or the people must be told.`
};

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
