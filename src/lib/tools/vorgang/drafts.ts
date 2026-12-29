import type { LetterDraft } from '../_shared/letters.js';

const L = (de: string, en: string) => ({ de, en });

/** the officer's advice on the question asked, from the provisions Daily finds for it */
export const recommendation: LetterDraft = {
	id: 'empfehlung',
	field: 'empfehlung',
	label: L('Empfehlung mit Vorschriften', 'Recommendation with provisions'),
	applies: () => true,
	needs: ['frage'],
	facts: ['bezeichnung', 'worum', 'frage'],
	also: L(
		'Das Modell benennt zuerst die Vorschriften, auf die es ankommt; Daily gibt ihm deren Text, und nur darauf darf die Empfehlung beruhen. Entscheiden müssen Sie, ob sie trägt.',
		'The model first names the provisions that matter; Daily gives it their text, and the recommendation may rest on nothing else. Whether it holds is for you to decide.'
	),
	sources: ({ bezeichnung, worum, frage }) =>
		[bezeichnung, worum, frage].filter((value) => typeof value === 'string').join('\n'),
	brief: `Draft the recommendation a data protection officer gives the controller on the question below (Art. 39(1)(a) GDPR).
Four to seven sentences: first what you advise to do or not to do; then why, with the provision that matters; then what has to be settled first, naming facts that are missing and would change the advice.
The controller decides, so advise and do not order. If a law that is not given can matter, such as competition law for advertising, name it without a section and say that it has to be checked.
Do not call the plan lawful or unlawful where that depends on facts not given.`
};
