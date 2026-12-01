import { error, fail } from '@sveltejs/kit';
import { db } from '#lib/server/db/index.js';
import { createLink, listLinks, MAX_LABEL, revokeLink } from '#lib/server/intake/links.js';
import { appMailConfig } from '#lib/server/mail-app.js';
import type { Actions, PageServerLoad } from './$types';

/** needs a signed-in user and the database; never part of a static build */
export const prerender = false;

export const load: PageServerLoad = async ({ locals, url }) => {
	if (!locals.user || !locals.organisation) error(403, 'No organisation');
	return {
		organisation: locals.organisation,
		links: await listLinks(db, locals.organisation.id),
		/** where a link leads; the token completes it */
		base: `${url.origin}/melden/`,
		/** without email the officer learns of reports from the start page only */
		mailAvailable: appMailConfig !== null
	};
};

function owner(locals: App.Locals) {
	if (!locals.user || !locals.organisation) error(403, 'No organisation');
	if (locals.organisation.role !== 'owner') error(403, 'Only owners manage links');
	return { userId: locals.user.id, organisationId: locals.organisation.id };
}

export const actions: Actions = {
	create: async ({ locals, request }) => {
		const { userId, organisationId } = owner(locals);
		const label = String((await request.formData()).get('label') ?? '')
			.replace(/\s+/g, ' ')
			.trim();
		if (!label || label.length > MAX_LABEL) return fail(400, { invalid: true, label });
		await createLink(db, organisationId, userId, label);
		return { created: label };
	},

	revoke: async ({ locals, request }) => {
		const { organisationId } = owner(locals);
		const id = (await request.formData()).get('id');
		if (typeof id !== 'string') error(400, 'id missing');
		await revokeLink(db, organisationId, id);
		return { revoked: true };
	}
};
