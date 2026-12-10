import type { LetterDraft } from '../_shared/letters.js';

const L = (de: string, en: string) => ({ de, en });

const nonconformity = (kategorie: unknown) => kategorie === 'wesentlich' || kategorie === 'gering';

/** the auditor's short notes as a finding: requirement, what was found, the evidence */
export const wording: LetterDraft = {
	id: 'sachverhalt',
	field: 'sachverhalt',
	label: L('Feststellung ausformulieren', 'Word the finding'),
	applies: () => true,
	needs: ['sachverhalt'],
	facts: ['kategorie', 'anforderung', 'ort', 'sachverhalt', 'nachweis'],
	brief: `Turn an auditor's short notes into the text of an audit finding, from the facts below.
Answer three things: what was found, in figures and facts; why it is a deviation, naming the requirement (audit criterion) as given; and where it was found, the area or activity. Then name the objective evidence and the sample it rests on; an audit looks at samples, so do not generalise beyond them.
Use verifiable wording such as "is / is not met", "was / was not presented", "is / is not set out". No judging or generalising words such as "comprehensive", "good", "conscientious", "exemplary" or "in line with requirements", no assumptions, no blame, no judging people, and no prescribed solution.
Keep every fact of the notes; add none. The grading is fixed.`
};

/** a corrective action against the root cause (ISO 27001 / 42001, 10.2) */
export const action: LetterDraft = {
	id: 'massnahme',
	field: 'massnahme',
	label: L('Korrekturmaßnahme vorschlagen', 'Propose a corrective action'),
	applies: (data) => nonconformity(data.kategorie),
	needs: ['sachverhalt', 'ursache'],
	facts: ['kategorie', 'anforderung', 'sachverhalt', 'ursache', 'sofort'],
	brief: `Propose the corrective action for a nonconformity found in an audit (ISO 27001 and ISO 42001, clause 10.2), from the facts below.
The action must remove the root cause given, so that the nonconformity does not recur; the immediate correction is already done and is not the action. Describe one or two concrete steps that can be checked later for effectiveness.
Do not name owners, dates or tools that are not in the facts.`
};

export const findingDrafts: LetterDraft[] = [wording, action];
