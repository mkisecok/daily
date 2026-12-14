import { nextNumber } from '#lib/records/numbering.js';
import { error } from '@sveltejs/kit';
import { browser } from '$app/env';
import type { Titles } from '#lib/records/format.js';
import { copyData } from '#lib/records/copy.js';
import { createLinks, type Backlinks, type Composed } from '#lib/records/links.js';
import { loadDetails } from '#lib/organisation/load.js';
import type { Details } from '#lib/organisation/slots.js';
import { getStore } from '#lib/records/store/index.js';
import { TIME } from '#lib/time/tool.js';
import type { Option, RecordData } from '#lib/records/types.js';
import type { Localized } from '#lib/tools/types.js';
import { fieldById } from '#lib/records/validate.js';
import { getLocale } from '#lib/paraglide/runtime.js';
import { lessonEntry, LESSON_REGISTER } from '#lib/tools/lesson-entry.js';
import { getRecordTool, getTool, listRecordTools, tools } from '#lib/tools/registry.js';
import type { EntryGenerator, PageLoad } from './$types';

/**
 * records come from the store (browser storage or the API), so the page
 * renders on the client only.
 */
export const ssr = false;

/** every built record tool, so static builds can prerender each list page */
export const entries: EntryGenerator = () =>
	tools
		.filter((tool) => tool.status !== 'planned' && getRecordTool(tool.slug))
		.map((tool) => ({ slug: tool.slug }));

/** a tool whose new entry can start from this one, and the field that points back */
export type Follow = { tool: string; name: Localized; field: string };

/** the tools that follow on from an entry of `slug`, as its definition names them */
function followsOf(slug: string, names: string[] = []): Follow[] {
	return names.flatMap((name) => {
		const next = getRecordTool(name);
		const field = next?.definition.sections
			.flatMap((section) => section.fields)
			.find((f) => f.type === 'reference' && f.tool === slug);
		return next && field ? [{ tool: name, name: next.manifest.name, field: field.id }] : [];
	});
}

/** where a new entry starts from: nothing, a copy of another entry, or the tool's example */
export type Start =
	| { kind: 'empty' }
	| { kind: 'copy'; of: string }
	| { kind: 'example' }
	| { kind: 'lesson'; of: string };

/**
 * `?eintrag=<id>` shows a record, `?neu=1` the empty form, otherwise the
 * list; `?archiviert=1` lists the archived records instead. With `?neu=1`,
 * `&vorlage=<id>` starts from a copy of that entry and `&beispiel=1` from
 * the tool's example; `&bezug=<field>:<id>` points a reference field to
 * that entry, as when a gap between registers is closed.
 */
export const load: PageLoad = async ({ params, data, url, depends }) => {
	const tool = getTool(params.slug);
	const recordTool = getRecordTool(params.slug);
	if (!tool || tool.status === 'planned' || !recordTool) error(404, 'Werkzeug nicht gefunden');
	depends('records:data');

	const definition = recordTool.definition;
	const base = {
		...data,
		tool,
		definition,
		titles: {} as Titles,
		choices: {} as Record<string, Option[]>,
		backlinks: [] as Backlinks,
		follows: [] as Follow[],
		composed: [] as Composed[],
		/** the organisation's details, for a document that names its contacts */
		details: {} as Details
	};
	// prerendering still calls load; the store only exists in the browser, which loads again
	if (!browser) return { ...base, view: 'list' as const, records: [], archived: false };

	const store = getStore();
	// time entries show in the matter's own time panel, not as links
	const links = createLinks(
		store,
		listRecordTools().filter((t) => t.manifest.slug !== TIME)
	);
	const id = url.searchParams.get('eintrag');

	if (id) {
		const detail = await store.get(id);
		if (!detail) return { ...base, view: 'detail' as const, detail };
		const [titles, choices, backlinks, organisation] = await Promise.all([
			links.titles(definition),
			links.choices(definition, id),
			links.backlinks(tool.slug, id),
			loadDetails()
		]);
		const composed = await Promise.all(
			(definition.composes ?? []).map(async (fieldId): Promise<Composed | null> => {
				const field = fieldById(definition, fieldId);
				const target = detail.record.data[fieldId];
				if (field?.type !== 'reference' || typeof target !== 'string') return null;
				const targetTool = getRecordTool(field.tool);
				const targetDetail = await store.get(target);
				if (!targetTool || !targetDetail) return null;
				return {
					tool: targetTool,
					record: targetDetail.record,
					backlinks: await links.backlinks(field.tool, target)
				};
			})
		);
		return {
			...base,
			view: 'detail' as const,
			detail,
			titles,
			choices,
			backlinks,
			follows: followsOf(tool.slug, definition.follows),
			composed: composed.filter((c): c is Composed => c !== null),
			details: organisation.details
		};
	}
	if (url.searchParams.get('neu') === '1') {
		const choices = await links.choices(definition);
		const template = url.searchParams.get('vorlage');
		let prefill: RecordData = {};
		let start: Start = { kind: 'empty' };
		if (template) {
			const source = await store.get(template);
			if (source && source.record.toolSlug === tool.slug) {
				const locale = getLocale() === 'en' ? 'en' : 'de';
				prefill = copyData(definition, source.record.data, locale);
				start = { kind: 'copy', of: source.record.title };
			}
		} else if (url.searchParams.get('schulung') && tool.slug === LESSON_REGISTER) {
			// a session of a training module, recorded from its page or the end of the presentation
			const lesson = url.searchParams.get('schulung')!;
			const entry = lessonEntry(lesson, getLocale());
			if (entry) {
				prefill = entry;
				start = { kind: 'lesson', of: String(entry.titel) };
			}
		} else if (url.searchParams.get('beispiel') === '1' && definition.example) {
			prefill = definition.example;
			start = { kind: 'example' };
		}
		const [field, target] = (url.searchParams.get('bezug') ?? '').split(':');
		const reference = field ? fieldById(definition, field) : undefined;
		if (reference?.type === 'reference' && target) {
			const linked = await store.get(target);
			if (linked?.record.toolSlug === reference.tool) prefill = { ...prefill, [field]: target };
		}
		if (definition.numbering) {
			// a new entry never takes over a number, also not from a copy or the example
			const [live, archived] = await Promise.all([
				store.list(tool.slug),
				store.list(tool.slug, { archived: true })
			]);
			prefill = {
				...prefill,
				[definition.numbering]: nextNumber([...live, ...archived], definition.numbering, new Date())
			};
		}
		return { ...base, view: 'new' as const, choices, prefill, start };
	}
	const archived = url.searchParams.get('archiviert') === '1';
	// a register printed as a document, such as the VVT, names the controller's address and DPO
	const [records, titles, organisation] = await Promise.all([
		store.list(tool.slug, { archived }),
		links.titles(definition),
		loadDetails()
	]);
	return {
		...base,
		view: 'list' as const,
		records,
		titles,
		archived,
		details: organisation.details
	};
};
