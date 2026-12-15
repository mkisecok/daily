import { describe, expect, it } from 'vitest';
import { fieldById } from '../records/validate.js';
import { categories, getLesson, getRecordTool, listedTools, tools } from './registry.js';
import { SLOTS, slotsIn } from '../organisation/slots.js';

const lessons = tools.filter((tool) => tool.shape === 'lesson');
const topics = (() => {
	const field = fieldById(getRecordTool('schulungsnachweis')!.definition, 'themen');
	return field && 'options' in field ? field.options.map((option) => option.value) : [];
})();

describe('lessons', () => {
	it('exist, sit in the area Schulung and count as a Schulungsnachweis topic', () => {
		expect(lessons.length).toBeGreaterThan(0);
		for (const tool of lessons) {
			const lesson = getLesson(tool.slug);
			expect(lesson, tool.slug).toBeDefined();
			expect(tool.category, tool.slug).toBe('schulung');
			expect(tool.version, tool.slug).toBe(lesson!.version);
			expect(topics, tool.slug).toContain(lesson!.topic);
		}
	});

	it('live in Schulungen, not in the tool catalogue or its search', () => {
		const listed = listedTools.map((tool) => tool.slug);
		for (const tool of lessons) expect(listed, tool.slug).not.toContain(tool.slug);
		expect(listed).not.toContain('schulungsnachweis');
		expect(categories).not.toContain('schulung');
	});

	it('stay short: at most fifteen slides of five points and half an hour', () => {
		for (const tool of lessons) {
			const lesson = getLesson(tool.slug)!;
			expect(lesson.slides.length, tool.slug).toBeLessThanOrEqual(15);
			expect(lesson.minutes, tool.slug).toBeLessThanOrEqual(30);
			for (const slide of lesson.slides) {
				expect(slide.points.length, slide.title.de).toBeGreaterThan(0);
				expect(slide.points.length, slide.title.de).toBeLessThanOrEqual(5);
			}
		}
	});

	it('cite the provisions on every slide', () => {
		for (const tool of lessons) {
			for (const slide of getLesson(tool.slug)!.slides) {
				expect(slide.cite?.length ?? 0, slide.title.de).toBeGreaterThan(0);
			}
		}
	});

	it('mark the organisation details by key, the same in German and English, and nothing else', () => {
		for (const tool of lessons) {
			for (const slide of getLesson(tool.slug)!.slides) {
				for (const value of [
					slide.title,
					...slide.points,
					...(slide.example ? [slide.example] : [])
				]) {
					expect(slotsIn(value.en), value.de).toEqual(slotsIn(value.de));
					for (const key of slotsIn(value.de)) expect(Object.keys(SLOTS), value.de).toContain(key);
					// a place to fill in is a detail of the organisation, never free square brackets
					expect(value.de + value.en, value.de).not.toMatch(/[[\]]/);
				}
			}
		}
	});

	it('end with three to five questions, each with exactly one right answer and a reason', () => {
		for (const tool of lessons) {
			const quiz = getLesson(tool.slug)!.quiz;
			expect(quiz.length, tool.slug).toBeGreaterThanOrEqual(3);
			expect(quiz.length, tool.slug).toBeLessThanOrEqual(5);
			for (const question of quiz) {
				expect(
					question.options.filter((o) => o.correct),
					question.text.de
				).toHaveLength(1);
				expect(question.options.length, question.text.de).toBeGreaterThanOrEqual(2);
				for (const option of question.options) expect(option.why.de, option.text.de).not.toBe('');
				expect(question.cite, question.text.de).toBeDefined();
			}
		}
	});
});
