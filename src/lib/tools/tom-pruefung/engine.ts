import { dayAt } from '../../records/deadlines.js';
import { gap, gapDeadlines, noteId } from '../../records/checks.js';
import type { DeadlineSpec, RecordEngine, RecordView } from '../../records/types.js';
import type { LegalBasis, Localized, QuestionnaireResult, Reason } from '../types.js';
import { definition } from './definition.js';
import { percent, sectionStats, tally, target } from './model.js';

const L = (de: string, en: string): Localized => ({ de, en });

/** a gap with a due date becomes a deadline, and so does the next review */
function deadlines(record: RecordView): DeadlineSpec[] {
	const list = gapDeadlines(definition, record);
	const next = record.data.naechste_pruefung;
	if (typeof next === 'string' && next) {
		list.push({
			kind: 'naechste-pruefung',
			label: L('TOM-Prüfung wiederholen', 'Repeat the TOM review'),
			dueAt: dayAt(next),
			cite: { law: 'DSGVO', ref: 'Art. 32 Abs. 1 lit. d' }
		});
	}
	return list;
}

/**
 * the fulfilment of the whole entry and of each section against the target:
 * every question not met or met in part is a reason, every section below the
 * target a note. Open questions keep the review open.
 */
function assess(record: RecordView): QuestionnaireResult {
	const sections = sectionStats(record.data);
	const all = tally(sections.flatMap((section) => section.items));
	const goal = target(record.data);
	const citations: LegalBasis[] = [
		{ law: 'DSGVO', ref: 'Art. 32 Abs. 1' },
		{ law: 'DSGVO', ref: 'Art. 28 Abs. 1' }
	];

	const reasons: Reason[] = sections.flatMap(({ items }) =>
		items
			.filter((item) => gap(item.answer === 'offen' ? null : item.answer))
			.map((item) => {
				const note = record.data[noteId(item.id)];
				const suffix = item.answer === 'teilweise' ? ' (teilweise)' : '';
				const partly = item.answer === 'teilweise' ? ' (partly)' : '';
				const detail = typeof note === 'string' && note.trim() ? ` – ${note.trim()}` : '';
				return {
					questionId: item.id,
					text: L(
						`${item.ref} ${item.text.de}${suffix}${detail}`,
						`${item.ref} ${item.text.en}${partly}${detail}`
					)
				};
			})
	);

	const notes: Localized[] = [];
	if (all.rate !== null) {
		notes.push(
			L(
				`Erfüllungsgrad ${percent(all.rate)} (Ziel ${goal} %): ${all.ja} von ${all.rated} bewerteten Fragen erfüllt, ${all.teilweise} teilweise, ${all.nein} nicht; ${all.entfaellt} entfallen.`,
				`Fulfilment ${percent(all.rate)} (target ${goal} %): ${all.ja} of ${all.rated} rated questions met, ${all.teilweise} partly, ${all.nein} not; ${all.entfaellt} not applicable.`
			)
		);
	}
	const below = sections.filter(
		({ tally: count }) => count.rate !== null && count.rate * 100 < goal
	);
	if (below.length > 0) {
		notes.push(
			L(
				`Unter dem Ziel: ${below.map(({ section, tally: count }) => `${section.id} ${section.title.de} ${percent(count.rate)}`).join(', ')}.`,
				`Below the target: ${below.map(({ section, tally: count }) => `${section.id} ${section.title.en} ${percent(count.rate)}`).join(', ')}.`
			)
		);
	}
	if (all.offen > 0) {
		notes.push(
			L(
				`${all.offen} von ${all.total} Fragen sind noch offen. Nicht passende Fragen auf „Entfällt“ setzen, damit die Auswertung vollständig ist.`,
				`${all.offen} of ${all.total} questions are still open. Set questions that do not fit to “not applicable”, so the evaluation is complete.`
			)
		);
	}
	const unexplained = sections
		.flatMap(({ items }) => items)
		.filter((item) => item.answer === 'ja' || item.answer === 'teilweise')
		.filter((item) => {
			const note = record.data[noteId(item.id)];
			return typeof note !== 'string' || !note.trim();
		}).length;
	if (unexplained > 0) {
		notes.push(
			L(
				`Bei ${unexplained} erfüllten oder teilweise erfüllten Fragen fehlt, wie die Maßnahme umgesetzt ist oder wo der Nachweis liegt. Ohne diese Angabe lässt sich die Umsetzung nicht kontrollieren.`,
				`For ${unexplained} questions met or partly met, how the measure is implemented or where the evidence is, is missing. Without it the implementation cannot be checked.`
			)
		);
	}

	const base = { reasons, notes, citations };
	if (all.rated === 0) {
		return {
			...base,
			verdict: 'conditional',
			outcome: 'offen',
			headline: L('Prüfung offen.', 'Review open.'),
			explanation: L(
				'Die Fragen jedes Abschnitts beantworten; die Auswertung zeigt dann den Erfüllungsgrad je Abschnitt.',
				'Answer the questions of each section; the evaluation then shows the fulfilment per section.'
			)
		};
	}
	if (all.nein > 0 || below.length > 0) {
		return {
			...base,
			verdict: 'positive',
			outcome: 'luecken',
			headline: L(
				`Lücken in den Maßnahmen: ${all.nein} nicht, ${all.teilweise} teilweise erfüllt.`,
				`Gaps in the measures: ${all.nein} not met, ${all.teilweise} partly met.`
			),
			explanation: L(
				'Vor dem Vertragsschluss die Lücken mit dem Auftragnehmer klären oder ihn nicht beauftragen (Art. 28 Abs. 1). Im laufenden Auftrag jede Lücke mit Frist erfassen und nachprüfen.',
				'Before the contract, resolve the gaps with the processor or do not engage them (Art. 28(1)). During the engagement, record each gap with a due date and check it again.'
			)
		};
	}
	if (all.teilweise > 0 || all.offen > 0) {
		return {
			...base,
			verdict: 'conditional',
			outcome: all.offen > 0 ? 'offen' : 'teilweise',
			headline:
				all.offen > 0
					? L(
							`Prüfung offen, ${all.offen} Fragen unbeantwortet.`,
							`Review open, ${all.offen} questions unanswered.`
						)
					: L('Überwiegend erfüllt.', 'Largely met.'),
			explanation: L(
				'Teilweise erfüllte Fragen mit Frist nachverfolgen und die offenen beantworten.',
				'Follow up the partly met questions with a due date and answer the open ones.'
			)
		};
	}
	return {
		...base,
		verdict: 'negative',
		outcome: 'erfuellt',
		headline: L('Maßnahmen erfüllt.', 'Measures met.'),
		explanation: L(
			'Alle zutreffenden Fragen sind erfüllt. Die Prüfung nach Art. 32 Abs. 1 lit. d regelmäßig wiederholen.',
			'All applicable questions are met. Repeat the review regularly under Art. 32(1)(d).'
		)
	};
}

export const engine: RecordEngine = { deadlines, assess };
export { definition };
