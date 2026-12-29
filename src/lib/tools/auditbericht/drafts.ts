import { formatValue } from '../../records/format.js';
import type { RecordData, RecordToolDefinition } from '../../records/types.js';
import { fieldById } from '../../records/validate.js';
import type { LetterDraft, Locale } from '../_shared/letters.js';
import { definition as audits } from '../auditprogramm/definition.js';
import { definition as findings } from '../feststellungen/definition.js';
import { rate, rated, sum, tally } from '../pruefkatalog/tally.js';

const L = (de: string, en: string) => ({ de, en });

/** the most serious first, as in the report */
const SEVERITY = ['wesentlich', 'gering', 'hinweis', 'positiv'];

/** findings described one by one; the counts cover all of them */
const MAX_FINDINGS = 25;
const MAX_TEXT = 600;

/** "label: value" per filled field */
function linesOf(
	definition: RecordToolDefinition,
	data: RecordData,
	ids: string[],
	locale: Locale
): string[] {
	return ids.flatMap((id) => {
		const field = fieldById(definition, id)!;
		const value = formatValue(field, data[id], locale).slice(0, MAX_TEXT);
		return value ? [`${field.label[locale]}: ${value}`] : [];
	});
}

/** what the audit was about and what it found, with every figure already counted */
export function auditFacts(
	audit: RecordData,
	found: RecordData[],
	checklists: RecordData[],
	locale: Locale
): string[] {
	const en = locale === 'en';
	const category = fieldById(findings, 'kategorie')!;
	const counts = SEVERITY.map((value) => ({
		value,
		count: found.filter(({ kategorie }) => kategorie === value).length
	})).filter(({ count }) => count > 0);
	const total = sum(checklists.map(tally));
	const percent = rate(total);
	const ranked = found.toSorted(
		(a, b) => SEVERITY.indexOf(String(a.kategorie)) - SEVERITY.indexOf(String(b.kategorie))
	);

	return [
		...linesOf(
			audits,
			audit,
			['ziele', 'gegenstand', 'kriterien', 'auditierte', 'durchgefuehrt_am'],
			locale
		),
		`${en ? 'Number of findings' : 'Anzahl der Feststellungen'}: ${found.length}${
			counts.length > 0
				? ` (${counts.map(({ value, count }) => `${formatValue(category, value, locale)}: ${count}`).join('; ')})`
				: ''
		}`,
		...(percent === null
			? []
			: [
					en
						? `Checklists: ${total.ja} of ${rated(total)} rated questions met (${percent} %)`
						: `Prüfkataloge: ${total.ja} von ${rated(total)} bewerteten Prüffragen erfüllt (${percent} %)`
				]),
		...ranked
			.slice(0, MAX_FINDINGS)
			.map(
				(finding, index) =>
					`${en ? 'Finding' : 'Feststellung'} ${index + 1}: ${linesOf(findings, finding, ['kategorie', 'titel', 'anforderung', 'ort', 'sachverhalt'], locale).join(' | ')}`
			)
	];
}

/** the summary for management, from the report's conclusion and the linked audit */
export const summary: LetterDraft = {
	id: 'zusammenfassung',
	field: 'zusammenfassung',
	label: L('Zusammenfassung für die Leitung', 'Summary for management'),
	applies: () => true,
	needs: ['audit', 'gesamturteil'],
	facts: ['gesamturteil', 'ziele_erreicht', 'ziele_hinweis', 'einschraenkungen'],
	also: L(
		'Dazu erhält das Modell das verknüpfte Audit, dessen Feststellungen und die Zahlen der Prüfkataloge; gezählt hat Daily.',
		'The model also gets the linked audit, its findings and the figures of the checklists; Daily did the counting.'
	),
	linked: async (data, store, locale) => {
		const audit = await store.get(String(data.audit));
		if (audit?.record.toolSlug !== 'auditprogramm') return null;

		const [found, checklists] = await Promise.all(
			['feststellungen', 'pruefkatalog'].map(async (slug) =>
				(await store.list(slug))
					.filter((record) => record.data.audit === data.audit)
					.map((record) => record.data)
			)
		);
		return auditFacts(audit.record.data, found, checklists, locale);
	},
	brief: `Write the summary of an audit report for management (ISO 19011, clause 6.5), from the facts below.
Two or three short paragraphs: what was audited, against which criteria and when; the overall conclusion exactly as given and the figures and findings it rests on, the major nonconformities first and by their subject; then what else management should know, such as limitations or objectives not achieved, only if the facts name it.
An audit looks at samples, so do not generalise beyond the findings. Use verifiable wording such as "is / is not met" or "was not presented". No judging or generalising words such as "comprehensive", "good", "solid", "exemplary" or "in line with requirements", no causes the facts do not give, no blame, and no actions: those stand in the findings.
Do not call a minor nonconformity or a note serious, and do not count or calculate anything yourself: the counts are given.`
};
