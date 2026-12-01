import { error, fail } from '@sveltejs/kit';
import { APP_ORIGIN } from '$app/env/private';
import { readReport } from '#lib/intake/report.js';
import { reportNotice } from '#lib/intake/notice.js';
import { db } from '#lib/server/db/index.js';
import { findLink, ownersOf, submitReport } from '#lib/server/intake/links.js';
import { createLimiter } from '#lib/server/intake/limit.js';
import { sendMail } from '#lib/server/mail-app.js';
import type { Actions, PageServerLoad } from './$types';

/** a public form on the server; never part of a static build */
export const prerender = false;

const perSender = createLimiter({ max: 5, windowMs: 10 * 60 * 1000 });
const perLink = createLimiter({ max: 60, windowMs: 24 * 60 * 60 * 1000 });

/** the organisation's name and the link's label; an unknown or revoked link is a plain 404 */
export const load: PageServerLoad = async ({ params, setHeaders }) => {
	const link = await findLink(db, params.token);
	if (!link) error(404, 'Link nicht gefunden');
	// the token is in the address: no referrer leaves, nothing is cached
	setHeaders({ 'referrer-policy': 'no-referrer', 'cache-control': 'private, no-store' });
	return { organisation: link.organisationName };
};

export const actions: Actions = {
	default: async ({ params, request, getClientAddress, url }) => {
		const link = await findLink(db, params.token);
		if (!link) error(404, 'Link nicht gefunden');
		const form = await request.formData();
		// a field people never see: something that fills it is not a person
		if (String(form.get('website') ?? '') !== '') return { done: true };
		if (!perSender.allow(`${link.id}:${getClientAddress()}`) || !perLink.allow(link.id)) {
			return fail(429, { limited: true });
		}
		const now = new Date();
		const read = readReport(form, now);
		if (!read.ok) return fail(400, { errors: read.errors, report: read.report });
		const filed = await submitReport(db, link, read.report, now);
		if (sendMail) {
			const send = sendMail;
			const owners = await ownersOf(db, link.organisationId);
			await Promise.allSettled(
				owners.map((owner) =>
					send({
						to: owner.email,
						...reportNotice({
							kind: read.report.kind,
							organisationId: link.organisationId,
							organisationName: link.organisationName,
							label: link.label,
							recordId: filed.id,
							origin: APP_ORIGIN ?? url.origin,
							locale: owner.locale
						})
					})
				)
			);
		}
		return { done: true, kind: read.report.kind, at: now.toISOString() };
	}
};
