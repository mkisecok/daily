/**
 * the management summary of a period report, drafted by AI from the
 * report's numbers. Only counts and the tools' own labels go in: no record
 * titles, so no names of people or projects. The report arrives from the
 * browser, which composes it, so every value is read defensively here.
 */
import { tools } from '../tools/registry.js';

type Locale = 'de' | 'en';

export const SUMMARY_SYSTEM = `You write the management summary at the top of a period report on data protection, AI governance and audits, from the figures below.
One paragraph of four to six sentences for management: what was done in the period, where things stand, and what needs attention, above all overdue deadlines and open findings with a negative rating.
Rules:
- Use only the figures given. Never add numbers, names, causes, trends or comparisons with earlier periods.
- Do not recommend measures; you may say what is overdue or open.
- Plain, factual language; no heading, list or markdown.
- Keep placeholders such as «NAME_1» exactly as written.`;

const num = (value: unknown) =>
	typeof value === 'number' && Number.isInteger(value) && value >= 0 ? value : 0;
const str = (value: unknown, max = 120) =>
	typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : '';
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value.slice(0, 100) : []);
const obj = (value: unknown): Record<string, unknown> =>
	value && typeof value === 'object' && !Array.isArray(value)
		? (value as Record<string, unknown>)
		: {};

/** a tool's name from the registry, never from the request */
function toolName(slug: unknown, locale: Locale): string | null {
	const tool = tools.find((t) => t.slug === slug);
	return tool ? tool.name[locale] : null;
}

const headline = (value: unknown, locale: Locale) => str(obj(value)[locale]);

function outcomes(value: unknown, locale: Locale): string {
	return list(value)
		.map((o) => {
			const line = headline(obj(o).headline, locale);
			return line ? `${line} ${num(obj(o).count)}` : null;
		})
		.filter((line) => line !== null)
		.join('; ');
}

/** "3 × label (tool)" per deadline kind, most frequent first */
function deadlineLines(value: unknown, locale: Locale): string[] {
	const counts = new Map<string, number>();
	for (const d of list(value)) {
		const name = toolName(obj(d).toolSlug, locale);
		const label = headline(obj(d).label, locale);
		if (!name || !label) continue;
		const key = `${label} (${name})`;
		counts.set(key, (counts.get(key) ?? 0) + 1);
	}
	return [...counts].sort((a, b) => b[1] - a[1]).map(([key, count]) => `${count} × ${key}`);
}

/** the report as plain lines for the model; null when it holds nothing */
export function summaryFacts(
	report: unknown,
	context: { kind: string; from: string; to: string },
	locale: Locale
): string | null {
	const en = locale === 'en';
	const r = obj(report);
	const lines: string[] = [
		`${en ? 'Report' : 'Bericht'}: ${str(context.kind, 60)}`,
		`${en ? 'Period' : 'Zeitraum'}: ${str(context.from, 10)} – ${str(context.to, 10)}`
	];
	let content = false;

	for (const s of list(r.sections)) {
		const section = obj(s);
		const name = toolName(section.slug, locale);
		if (!name) continue;
		content = true;
		const parts = [
			en
				? `${num(section.total)} entries, ${num(section.created)} new and ${num(section.updated)} changed in the period`
				: `${num(section.total)} Einträge, davon im Zeitraum ${num(section.created)} neu und ${num(section.updated)} geändert`
		];
		const states = list(section.states)
			.map((st) => `${str(obj(st).label, 60)} ${num(obj(st).count)}`)
			.join(', ');
		if (states) parts.push(`${en ? 'status' : 'Stand'}: ${states}`);
		const rated = outcomes(section.outcomes, locale);
		if (rated) parts.push(`${en ? 'assessment' : 'Bewertung'}: ${rated}`);
		lines.push(`${name}: ${parts.join('; ')}`);
	}

	const deadlines = obj(r.deadlines);
	const overdue = deadlineLines(deadlines.overdue, locale);
	const upcoming = deadlineLines(deadlines.upcoming, locale);
	lines.push(
		`${en ? 'Overdue deadlines' : 'Überfällige Fristen'}: ${overdue.length ? overdue.join('; ') : en ? 'none' : 'keine'}`
	);
	lines.push(
		`${en ? 'Deadlines in the next 90 days' : 'Fristen in den nächsten 90 Tagen'}: ${upcoming.length ? upcoming.join('; ') : en ? 'none' : 'keine'}`
	);
	if (overdue.length || upcoming.length) content = true;

	for (const run of list(r.runs)) {
		const name = toolName(obj(run).slug, locale);
		if (!name) continue;
		content = true;
		const rated = outcomes(obj(run).outcomes, locale);
		lines.push(
			`${name}: ${num(obj(run).count)} ${en ? 'assessments saved' : 'gespeicherte Prüfungen'}${rated ? `; ${rated}` : ''}`
		);
	}
	return content ? lines.join('\n') : null;
}
