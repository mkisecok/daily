/**
 * a question about the law, answered by AI from the texts in Daily. Daily
 * picks the provisions first; the model may answer only from them and must
 * name the ones it relies on. Citations of provisions that were not given
 * are dropped, and an answer that mentions an article or section without a
 * citation behind it is flagged. Without any valid citation there is no
 * answer, only the provisions found.
 */
import type { SearchEntry } from '../server/normen.js';
import { LAWS } from './laws.js';
import { fold } from './search.js';
import type { LawId } from './types.js';

const STOP = new Set(
	(
		'der die das den dem des ein eine einer eines einem einen und oder aber nicht kein keine ' +
		'ist sind wird werden wurde muss mussen darf durfen kann konnen soll sollen bei mit von vom ' +
		'zu zum zur fur auf aus an am im in ins uber unter nach vor wie was wer wann welche welcher ' +
		'welches wenn dass ob es er sie wir ihr ich man sich auch noch nur so als mehr gilt gelten ' +
		'the a an and or not no is are be been must may can shall should for of on in at to from ' +
		'with by as what which who when how if that this it we our does do apply applies'
	).split(' ')
);

/** words of a question as search stems: folded, without stop words, long words cut */
export function terms(question: string): string[] {
	return [
		...new Set(
			fold(question)
				.split(/[^a-z0-9]+/)
				.filter((t) => t.length > 2 && !STOP.has(t))
				.map((t) => (t.length > 6 ? t.slice(0, -2) : t))
		)
	];
}

const LAW_NAMES: [RegExp, LawId][] = [
	[/^(dsgvo|gdpr|ds-gvo)/i, 'dsgvo'],
	[/^(ki-vo|ki-verordnung|ai act|aia)/i, 'ki-vo'],
	[/^(data act|datenverordnung)/i, 'data-act'],
	[/^bdsg/i, 'bdsg'],
	[/^(tdddg|ttdsg)/i, 'tdddg'],
	[/^betrvg/i, 'betrvg']
];

const lawAfter = (rest: string): LawId | null =>
	LAW_NAMES.find(([pattern]) => pattern.test(rest.trimStart()))?.[1] ?? null;

type Mention = {
	text: string;
	number: string;
	law: LawId | null;
	/** the name of a law Daily does not have, such as UWG */
	other?: string;
};

/** an abbreviation with two capitals, as laws have them: UWG, StGB, GewO */
const OTHER_LAW = /^[A-ZÄÖÜ][a-zäöü]*[A-ZÄÖÜ][A-Za-zÄÖÜäöü]*/;

/** "Art. 6 DSGVO", "§ 26 BDSG", "Article 22": what a text refers to */
export function mentions(text: string): Mention[] {
	const out: Mention[] = [];
	const pattern = /(?:\bArt(?:\.|ikel\b|icle\b)|§|\bSection\b)\s*(\d+[a-z]?)/gi;
	for (const match of text.matchAll(pattern)) {
		const rest = text.slice(match.index + match[0].length, match.index + match[0].length + 40);
		// "Abs. 1 lit. a DSGVO": the law can follow the paragraph and point
		const tail = rest.replace(
			/^(\s*(Abs\.|Absatz|UAbs\.|Unterabsatz|lit\.|Buchstabe|Satz|Nr\.|Nummer|para\.|\(\d+\)|\([a-z]\)|\d+|[a-z]\b)\s*)*/i,
			''
		);
		const law = lawAfter(tail);
		const other = law ? undefined : OTHER_LAW.exec(tail.trimStart())?.[0];
		out.push({ text: match[0], number: match[1].toLowerCase(), law, ...(other && { other }) });
	}
	return out;
}

/** the provisions most likely to answer the question, best first */
export function retrieve(index: SearchEntry[], question: string, k = 8): SearchEntry[] {
	const wanted = terms(question);
	const named = mentions(question);
	const n = index.length;
	const folded = index.map((e) => ({
		entry: e,
		head: fold(`${e.label} ${e.title}`),
		body: fold(e.text)
	}));
	// rarer words weigh more
	const idf = new Map(
		wanted.map((t) => {
			const df = folded.filter((f) => f.head.includes(t) || f.body.includes(t)).length;
			return [t, Math.log((n + 1) / (df + 1))];
		})
	);
	const scored = folded.map((f) => {
		let score = 0;
		for (const t of wanted) {
			const weight = idf.get(t) ?? 0;
			if (f.head.includes(t)) score += 3 * weight;
			if (f.body.includes(t)) score += weight;
		}
		const number = f.entry.label.split(' ').pop()!.toLowerCase();
		if (
			named.some((m) => m.number === number && (m.law === null || m.law === f.entry.law)) &&
			!f.entry.label.startsWith('ErwG') &&
			!f.entry.label.startsWith('Recital')
		) {
			score += 100;
		}
		// recitals explain; the binding text comes first
		if (f.entry.label.startsWith('ErwG') || f.entry.label.startsWith('Recital')) score *= 0.6;
		return { entry: f.entry, score };
	});
	return scored
		.filter((s) => s.score > 0)
		.sort((a, b) => b.score - a.score)
		.slice(0, k)
		.map((s) => s.entry);
}

/**
 * asks which provisions bear on a question. People ask about a "stolen
 * laptop" where the law says "personal data breach", so a search in the
 * texts alone misses the article; the model knows its number. What it names
 * only decides which texts are looked up.
 */
export const LOCATE_SYSTEM = `You name the provisions a data protection officer in Germany would open to answer the question below.
Choose from: DSGVO, BDSG, KI-VO, Data Act, TDDDG, BetrVG.
Rules:
- Name the four to eight provisions that matter most, the most important first, each on its own line as "Art. 6 DSGVO", "§ 26 BDSG" or "Art. 50 KI-VO".
- Think of the legal basis, the rights and duties the question touches, and special rules for employees, children, health data or AI where they apply.
- Only the list: no explanation and no answer to the question.`;

/** the provisions the model named, as far as Daily has them, then those the search finds */
export function passagesFor(
	index: SearchEntry[],
	question: string,
	named: string,
	k = 8
): SearchEntry[] {
	const found = mentions(named).flatMap(({ number, law }) => {
		const entry = index.find(
			({ law: own, label }) =>
				own === law &&
				/^(Art|§|Section)/.test(label) &&
				label.split(' ')[1].toLowerCase() === number
		);
		return entry ? [entry] : [];
	});
	return [...new Set([...found, ...retrieve(index, question, k)])].slice(0, k);
}

const lawName = (law: LawId) => LAWS.find((l) => l.id === law)!.law;

export const refOf = (entry: Pick<SearchEntry, 'law' | 'id'>) => `${entry.law}/${entry.id}`;

/** longest text per provision sent to the model */
const MAX_PASSAGE = 2500;

export function askSystem(locale: 'de' | 'en'): string {
	return `You answer questions about EU and German data protection and AI law, using only the provisions given below the question.
Answer with JSON only, no code fence: {"answer": "…", "cites": [{"ref": "<ref>", "why": "…"}]}
- "answer": three to six sentences in plain language, naming the provisions as "Art. 6 Abs. 1 DSGVO" or "§ 26 BDSG". Mention no provision that is not in "cites".
- "cites": each provision the answer relies on, "ref" exactly as given in brackets, "why" one short sentence on what it says for the question.
- Use only the provisions given. If they do not answer the question, give "answer": "" and "cites": [].
- No legal advice for the specific case; say where it depends on the facts.
- Write in ${locale === 'en' ? 'English' : 'German'}.`;
}

export function askInput(question: string, passages: SearchEntry[]): string {
	return `Question: ${question}\n\n${provisionsFor(passages)}`;
}

/** the provisions as the model gets them, each with its reference in brackets */
export function provisionsFor(passages: SearchEntry[]): string {
	return [
		'Provisions:',
		...passages.map(
			(p) =>
				`[${refOf(p)}] ${p.label} ${lawName(p.law)}${p.title ? ` – ${p.title}` : ''}\n${p.text.slice(0, MAX_PASSAGE)}`
		)
	].join('\n\n');
}

export type Citation = { law: LawId; id: string; label: string; title: string; why: string };

export type Answer = {
	/** null when the provisions found do not answer the question */
	answer: string | null;
	cites: Citation[];
	/** provisions the answer names without citing them */
	unbacked: string[];
};

/** the model's JSON, held against the provisions it was given; null when unreadable */
export function answerFrom(reply: string, passages: SearchEntry[]): Answer | null {
	let data: unknown;
	try {
		data = JSON.parse(
			reply
				.trim()
				.replace(/^```(?:json)?\s*/i, '')
				.replace(/\s*```$/, '')
		);
	} catch {
		return null;
	}
	if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
	const raw = data as { answer?: unknown; cites?: unknown };
	const given = new Map(passages.map((p) => [refOf(p), p]));
	const cites: Citation[] = [];
	for (const c of Array.isArray(raw.cites) ? raw.cites : []) {
		const ref = typeof c?.ref === 'string' ? c.ref.trim().replace(/^\[|\]$/g, '') : '';
		const entry = given.get(ref);
		if (!entry || cites.some((x) => refOf(x) === ref)) continue;
		cites.push({
			law: entry.law,
			id: entry.id,
			label: `${entry.label} ${lawName(entry.law)}`,
			title: entry.title,
			why: typeof c.why === 'string' ? c.why.trim().slice(0, 300) : ''
		});
	}
	const answer = typeof raw.answer === 'string' ? raw.answer.trim().slice(0, 3000) : '';
	if (!answer || cites.length === 0) return { answer: null, cites: [], unbacked: [] };

	const unbacked = mentions(answer)
		.filter((mention) => !cites.some((cite) => refersTo(mention, cite)))
		.map(nameOf);
	return { answer, cites, unbacked: [...new Set(unbacked)] };
}

const refersTo = ({ number, law, other }: Mention, to: Pick<SearchEntry, 'law' | 'label'>) =>
	!other &&
	to.label.split(' ')[1]?.toLowerCase() === number &&
	(law === null || law === to.law) &&
	!/^(ErwG|Recital|Anhang|Annex)/.test(to.label);

const nameOf = ({ text, law, other }: Mention) =>
	[text, law ? lawName(law) : other].filter(Boolean).join(' ');

/** the provisions a text rests on, of those it was given, and what it names besides */
export function citedIn(
	text: string,
	passages: SearchEntry[]
): { cites: Citation[]; unbacked: string[] } {
	const cited = new Set<SearchEntry>();
	const unbacked = new Set<string>();
	for (const mention of mentions(text)) {
		const passage = passages.find((entry) => refersTo(mention, entry));
		if (passage) cited.add(passage);
		else unbacked.add(nameOf(mention));
	}
	const cites = [...cited].map(({ law, id, label, title }) => ({
		law,
		id,
		label: `${label} ${lawName(law)}`,
		title,
		why: ''
	}));
	return { cites, unbacked: [...unbacked] };
}
