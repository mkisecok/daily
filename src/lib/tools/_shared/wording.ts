import type { Localized } from '../types.js';

/**
 * words that judge or generalise instead of stating what was found: an
 * audit text says what is or is not met, on the sample looked at
 */
const LOADED = [
	'pflichtbewusst',
	'umfassend',
	'vorbildlich',
	'hervorragend',
	'einwandfrei',
	'lückenlos',
	'anforderungsgerecht',
	'nachlässig',
	'schlampig',
	'katastrophal',
	'gut',
	'conscientious',
	'comprehensive',
	'comprehensively',
	'exemplary',
	'excellent',
	'flawless',
	'careless',
	'sloppy'
];

/**
 * a word and its inflected forms (umfassend, umfassende, umfassenden …), on
 * its own: after the start or a non-letter, which is matched rather than
 * looked behind for, as older Safari versions lack lookbehind
 */
const pattern = new RegExp(
	`(^|[^\\p{L}])((?:${LOADED.join('|')})(?:e|en|er|es|em)?)(?!\\p{L})`,
	'giu'
);

/** the loaded words of a text, each once, in the order they appear */
export function loadedWords(text: unknown): string[] {
	if (typeof text !== 'string') return [];
	const found = [...text.matchAll(pattern)].map((match) => match[2]!.toLowerCase());
	return [...new Set(found)];
}

/** a note asking for verifiable wording, or null when the text has no loaded words */
export function wordingNote(text: unknown, field: Localized): Localized | null {
	const words = loadedWords(text);
	if (words.length === 0) return null;
	const quoted = (open: string, close: string) =>
		words.map((word) => `${open}${word}${close}`).join(', ');
	return {
		de: `Wertende oder verallgemeinernde Wörter in „${field.de}“: ${quoted('„', '“')}. Prüfbar formulieren, etwa „ist / ist nicht erfüllt“ oder „wurde / wurde nicht vorgelegt“, und die betrachtete Stichprobe nennen.`,
		en: `Judging or generalising words in “${field.en}”: ${quoted('“', '”')}. Word it so it can be checked, such as “is / is not met” or “was / was not presented”, and name the sample looked at.`
	};
}
