import { error, fail, redirect } from '@sveltejs/kit';
import { ai } from '#lib/server/ai/index.js';
import { db } from '#lib/server/db/index.js';
import {
	cleanName,
	createClientOrganisation,
	listOrganisations,
	ORG_COOKIE,
	renameOrganisation,
	setOrganisationAi
} from '#lib/server/org.js';
import { clientOverview } from '#lib/server/overview.js';
import { storeOf } from '#lib/server/record-api.js';
import { safeTarget } from '#lib/workspace/clients.js';
import type { Actions, PageServerLoad, RequestEvent } from './$types';

/** needs a signed-in user and the database; never part of a static build */
export const prerender = false;

export const load: PageServerLoad = async (event) => {
	const { locals, url } = event;
	if (!locals.user) error(401, 'Not signed in');
	const user = locals.user;
	const organisations = await listOrganisations(db, user.id);
	// `?zu=<id>&ziel=<path>`: a link from an email opens an entry of that client, switching first
	const target = organisations.find((o) => o.id === url.searchParams.get('zu'));
	if (target) {
		remember(event, target.id);
		redirect(303, safeTarget(url.searchParams.get('ziel')));
	}
	return {
		organisations,
		/** what is due in every organisation; only worth showing with more than one */
		overview:
			organisations.length > 1
				? await clientOverview(organisations, (id) => storeOf(id, user.id))
				: null,
		activeId: locals.organisation?.id ?? null,
		/** the deployment has a model endpoint; without one the switch is not shown */
		aiAvailable: ai !== null
	};
};

function remember(event: RequestEvent, organisationId: string) {
	event.cookies.set(ORG_COOKIE, organisationId, {
		path: '/',
		httpOnly: true,
		sameSite: 'lax',
		secure: event.url.protocol === 'https:',
		maxAge: 60 * 60 * 24 * 365
	});
}

export const actions: Actions = {
	create: async (event) => {
		if (!event.locals.user) error(401, 'Not signed in');
		const name = cleanName((await event.request.formData()).get('name'));
		if (!name) return fail(400, { action: 'create' as const, invalid: true });
		const org = await createClientOrganisation(db, event.locals.user.id, name);
		remember(event, org.id);
		return { switched: org.name };
	},

	/** switches the active organisation; with `ziel`, goes on to that page of Daily */
	switch: async (event) => {
		if (!event.locals.user) error(401, 'Not signed in');
		const form = await event.request.formData();
		const id = form.get('id');
		const org = (await listOrganisations(db, event.locals.user.id)).find((o) => o.id === id);
		if (!org) error(404, 'Organisation not found');
		remember(event, org.id);
		if (form.has('ziel')) redirect(303, safeTarget(form.get('ziel')));
		return { switched: org.name };
	},

	rename: async ({ request, locals }) => {
		if (!locals.user) error(401, 'Not signed in');
		const form = await request.formData();
		const id = form.get('id');
		const name = cleanName(form.get('name'));
		if (typeof id !== 'string') error(400, 'id missing');
		if (!name) return fail(400, { action: 'rename' as const, id, invalid: true });
		if (!(await renameOrganisation(db, locals.user.id, id, name))) error(403, 'Not an owner');
		return { renamed: id };
	},

	ai: async ({ request, locals }) => {
		if (!locals.user) error(401, 'Not signed in');
		if (!ai) error(404, 'AI is not set up');
		const form = await request.formData();
		const id = form.get('id');
		if (typeof id !== 'string') error(400, 'id missing');
		const enabled = form.get('enabled') === 'on';
		if (!(await setOrganisationAi(db, locals.user.id, id, enabled))) error(403, 'Not an owner');
		return { ai: enabled };
	}
};
