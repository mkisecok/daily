import { m } from '#lib/paraglide/messages.js';
import { getLocale } from '#lib/paraglide/runtime.js';
import type { Answer } from '../model.js';

export const LABEL: Record<Answer, () => string> = {
	ja: m.answer_yes,
	teilweise: m.answer_partly,
	nein: m.answer_no,
	entfaellt: m.answer_na,
	offen: m.tomp_open
};

/** the section's title without the long tail, for chart labels */
export const short = (title: string) =>
	title.replace(' und Ausfallsicherheit', '').replace(' Fragen', '').replace(' questions', '');

/** an ISO date as the reader writes it */
export const day = (iso: string) => {
	const date = new Date(`${iso}T00:00:00`);
	return Number.isNaN(date.getTime())
		? iso
		: date.toLocaleDateString(getLocale(), { day: '2-digit', month: '2-digit', year: 'numeric' });
};
