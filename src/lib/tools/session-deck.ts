import {
	PROCESSING_ON_SLIDE,
	type AiRow,
	type DepartmentSlides,
	type ProcessingRow
} from './lesson-department.js';
import type { Lesson, Localized, QuizQuestion, Slide, ToolManifest } from './types.js';

type Module = { manifest: ToolManifest; lesson: Lesson };

/**
 * one step of a presentation: the cover, a module's title, a slide, a
 * department's own slide, a question, and the end
 */
export type DeckStep =
	| { kind: 'cover'; title: Localized; audience: Localized; minutes: number }
	| { kind: 'module'; title: Localized; n: number; total: number }
	| { kind: 'slide'; slide: Slide }
	/** what the department processes; the rows past the slide's limit are counted, not shown */
	| { kind: 'processing'; bereich: string; rows: ProcessingRow[]; more: number }
	| { kind: 'ai'; bereich: string; rows: AiRow[] }
	| { kind: 'question'; question: QuizQuestion; n: number; total: number }
	| { kind: 'end'; title: Localized };

/** one module on its own, as it was always presented: cover, slides, questions, end */
export function lessonDeck({ manifest, lesson }: Module): DeckStep[] {
	return [
		{ kind: 'cover', title: manifest.name, audience: lesson.audience, minutes: lesson.minutes },
		...lesson.slides.map((slide) => ({ kind: 'slide' as const, slide })),
		...questions(lesson),
		{ kind: 'end', title: manifest.name }
	];
}

function questions(lesson: Lesson): DeckStep[] {
	return lesson.quiz.map((question, index) => ({
		kind: 'question' as const,
		question,
		n: index + 1,
		total: lesson.quiz.length
	}));
}

export type SessionDeck = {
	steps: DeckStep[];
	/** how many rows the department slides showed, for the record's notes */
	shown: { vvt: number; ki: number };
};

/**
 * a session of several modules: a cover, then each module with a title
 * step, its slides and its questions, then the end. For a department the
 * processing slide follows the Grundlagen slide marked for it (or opens
 * the session when Grundlagen is not part of it) and the AI slide follows
 * the KI slide on approved tools (and is left out without that module).
 * A department slide with no rows is left out.
 */
export function sessionDeck(
	title: string,
	modules: Module[],
	bereich: string,
	department: DepartmentSlides
): SessionDeck {
	const name = bereich.trim();
	const processing = name ? department.processing : [];
	const ai = name ? department.ai : [];
	const processingStep: DeckStep | null =
		processing.length > 0
			? {
					kind: 'processing',
					bereich: name,
					rows: processing.slice(0, PROCESSING_ON_SLIDE),
					more: Math.max(0, processing.length - PROCESSING_ON_SLIDE)
				}
			: null;
	const aiStep: DeckStep | null = ai.length > 0 ? { kind: 'ai', bereich: name, rows: ai } : null;

	const anchored = (kind: 'processing' | 'ai') =>
		modules.some(({ lesson }) => lesson.slides.some((slide) => slide.department === kind));
	let shownProcessing = false;
	let shownAi = false;

	const steps: DeckStep[] = [
		{
			kind: 'cover',
			title: { de: title, en: title },
			audience: { de: name || 'Alle Beschäftigten', en: name || 'All staff' },
			minutes: modules.reduce((sum, { lesson }) => sum + lesson.minutes, 0)
		}
	];
	if (processingStep && !anchored('processing')) {
		steps.push(processingStep);
		shownProcessing = true;
	}
	modules.forEach(({ manifest, lesson }, index) => {
		steps.push({ kind: 'module', title: manifest.name, n: index + 1, total: modules.length });
		for (const slide of lesson.slides) {
			steps.push({ kind: 'slide', slide });
			if (slide.department === 'processing' && processingStep) {
				steps.push(processingStep);
				shownProcessing = true;
			}
			if (slide.department === 'ai' && aiStep) {
				steps.push(aiStep);
				shownAi = true;
			}
		}
		steps.push(...questions(lesson));
	});
	steps.push({ kind: 'end', title: { de: title, en: title } });

	return {
		steps,
		shown: {
			vvt: shownProcessing ? Math.min(processing.length, PROCESSING_ON_SLIDE) : 0,
			ki: shownAi ? ai.length : 0
		}
	};
}
