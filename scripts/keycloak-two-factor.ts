/**
 * makes the second factor mandatory in the Keycloak realm, through the
 * admin REST API. Safe to run again: an existing set-up is kept, the client
 * settings are written each time.
 *
 *   pnpm keycloak:two-factor                       (development)
 *   node build-worker/keycloak-two-factor.js       (in the image, see infra/deploy.sh)
 *
 * The browser flow gets two levels of authentication: "pwd" (password) and
 * "2fa" (password plus a one-time code from an authenticator app). The web
 * client asks for "2fa" by default and gets an `acr` claim naming the level
 * reached; Daily refuses a sign-in without "2fa" (src/lib/server/auth/factor.ts).
 * A user without an authenticator is asked to set one up while signing in.
 *
 * Environment:
 *   KEYCLOAK_ADMIN_URL   the server, e.g. http://keycloak:8080 (default http://localhost:8080)
 *   KEYCLOAK_REALM       default `daily`
 *   KEYCLOAK_CLIENT_ID   the web client, default `daily-web`
 *   and either KC_SETUP_CLIENT_ID + KC_SETUP_CLIENT_SECRET (a service account
 *   with the admin role in `master`) or KC_BOOTSTRAP_ADMIN_USERNAME +
 *   KC_BOOTSTRAP_ADMIN_PASSWORD (an admin user in `master` without OTP).
 */

const server = (process.env.KEYCLOAK_ADMIN_URL ?? 'http://localhost:8080').replace(/\/$/, '');
const realm = process.env.KEYCLOAK_REALM ?? 'daily';
const webClient = process.env.KEYCLOAK_CLIENT_ID ?? 'daily-web';

/** the browser flow this script owns */
const FLOW = 'browser-2fa';
/** levels of authentication, as the web client names them */
const LEVELS = { pwd: 1, '2fa': 2 } as const;
/** a level reached stays valid this long for sign-ins through the Keycloak session */
const MAX_AGE_SECONDS = 10 * 60 * 60;

type Execution = {
	id: string;
	level: number;
	providerId?: string;
	displayName?: string;
	authenticationFlow?: boolean;
	requirement: string;
};

let token = '';

async function adminToken(): Promise<string> {
	const form = new URLSearchParams();
	if (process.env.KC_SETUP_CLIENT_ID) {
		form.set('grant_type', 'client_credentials');
		form.set('client_id', process.env.KC_SETUP_CLIENT_ID);
		form.set('client_secret', process.env.KC_SETUP_CLIENT_SECRET ?? '');
	} else if (process.env.KC_BOOTSTRAP_ADMIN_USERNAME) {
		form.set('grant_type', 'password');
		form.set('client_id', 'admin-cli');
		form.set('username', process.env.KC_BOOTSTRAP_ADMIN_USERNAME);
		form.set('password', process.env.KC_BOOTSTRAP_ADMIN_PASSWORD ?? '');
	} else {
		throw new Error(
			'Set KC_SETUP_CLIENT_ID and KC_SETUP_CLIENT_SECRET, or KC_BOOTSTRAP_ADMIN_USERNAME and KC_BOOTSTRAP_ADMIN_PASSWORD'
		);
	}
	const response = await fetch(`${server}/realms/master/protocol/openid-connect/token`, {
		method: 'POST',
		body: form
	});
	if (!response.ok) throw new Error(`Admin sign-in failed: ${response.status}`);
	return ((await response.json()) as { access_token: string }).access_token;
}

async function api<T = unknown>(method: string, path: string, body?: unknown): Promise<T> {
	const response = await fetch(`${server}/admin/realms/${realm}${path}`, {
		method,
		headers: {
			authorization: `Bearer ${token}`,
			...(body === undefined ? {} : { 'content-type': 'application/json' })
		},
		body: body === undefined ? undefined : JSON.stringify(body)
	});
	if (!response.ok) {
		throw new Error(`${method} ${path}: ${response.status} ${await response.text()}`);
	}
	const text = await response.text();
	return (text ? JSON.parse(text) : undefined) as T;
}

const flowPath = (alias: string) => `/authentication/flows/${encodeURIComponent(alias)}`;

/** the direct child of `parent` just added, matched by provider or sub-flow alias */
async function child(parent: string, match: (e: Execution) => boolean): Promise<Execution> {
	const executions = await api<Execution[]>('GET', `${flowPath(parent)}/executions`);
	const found = executions.filter((e) => e.level === 0 && match(e)).at(-1);
	if (!found) throw new Error(`Execution not found in ${parent}`);
	return found;
}

async function setRequirement(parent: string, execution: Execution, requirement: string) {
	await api('PUT', `${flowPath(parent)}/executions`, { ...execution, requirement });
}

async function addStep(parent: string, provider: string, requirement: string, level?: number) {
	await api('POST', `${flowPath(parent)}/executions/execution`, { provider });
	const execution = await child(parent, (e) => e.providerId === provider);
	await setRequirement(parent, execution, requirement);
	if (level !== undefined) {
		await api('POST', `/authentication/executions/${execution.id}/config`, {
			alias: `${parent}-level`,
			config: { 'loa-condition-level': String(level), 'loa-max-age': String(MAX_AGE_SECONDS) }
		});
	}
}

async function addSubflow(parent: string, alias: string, requirement: string) {
	await api('POST', `${flowPath(parent)}/executions/flow`, {
		alias,
		type: 'basic-flow',
		provider: 'registration-page-form',
		description: ''
	});
	const execution = await child(parent, (e) => !!e.authenticationFlow && e.displayName === alias);
	await setRequirement(parent, execution, requirement);
}

/**
 * Keycloak session, or the forms: password at level 1, then the one-time
 * code at level 2. The code step is required, so a user without an
 * authenticator is sent to set one up.
 */
async function createFlow() {
	await api('POST', '/authentication/flows', {
		alias: FLOW,
		description: 'Daily: password and one-time code, set up by scripts/keycloak-two-factor.ts',
		providerId: 'basic-flow',
		topLevel: true,
		builtIn: false
	});
	await addStep(FLOW, 'auth-cookie', 'ALTERNATIVE');
	await addSubflow(FLOW, `${FLOW}-forms`, 'ALTERNATIVE');
	await addSubflow(`${FLOW}-forms`, `${FLOW}-password`, 'CONDITIONAL');
	await addStep(`${FLOW}-password`, 'conditional-level-of-authentication', 'REQUIRED', LEVELS.pwd);
	await addStep(`${FLOW}-password`, 'auth-username-password-form', 'REQUIRED');
	await addSubflow(`${FLOW}-forms`, `${FLOW}-code`, 'CONDITIONAL');
	await addStep(`${FLOW}-code`, 'conditional-level-of-authentication', 'REQUIRED', LEVELS['2fa']);
	await addStep(`${FLOW}-code`, 'auth-otp-form', 'REQUIRED');
}

async function main() {
	// Keycloak may still be starting, e.g. right after `docker compose up`
	for (let attempt = 1; ; attempt++) {
		try {
			token = await adminToken();
			break;
		} catch (error) {
			if (attempt >= 60) throw error;
			await new Promise((resolve) => setTimeout(resolve, 2000));
		}
	}

	const current = await api<{ browserFlow?: string }>('GET', '');
	if (current.browserFlow !== FLOW) {
		// a flow left half-built by an earlier failed run is rebuilt
		const flows = await api<{ id: string; alias: string }[]>('GET', '/authentication/flows');
		const stale = flows.find((f) => f.alias === FLOW);
		if (stale) await api('DELETE', `/authentication/flows/${stale.id}`);
		await createFlow();
		console.log(`flow ${FLOW} created`);
	}

	// authenticator apps expect SHA-1, six digits, 30 seconds
	await api('PUT', '', {
		browserFlow: FLOW,
		otpPolicyType: 'totp',
		otpPolicyAlgorithm: 'HmacSHA1',
		otpPolicyDigits: 6,
		otpPolicyPeriod: 30
	});
	const setup = await api<Record<string, unknown>>(
		'GET',
		'/authentication/required-actions/CONFIGURE_TOTP'
	);
	if (!setup.enabled) {
		await api('PUT', '/authentication/required-actions/CONFIGURE_TOTP', {
			...setup,
			enabled: true
		});
	}

	const [client] = await api<{ id: string; attributes?: Record<string, string> }[]>(
		'GET',
		`/clients?clientId=${encodeURIComponent(webClient)}`
	);
	if (!client) throw new Error(`Client ${webClient} not found in realm ${realm}`);
	await api('PUT', `/clients/${client.id}`, {
		...client,
		attributes: {
			...client.attributes,
			'acr.loa.map': JSON.stringify(LEVELS),
			'default.acr.values': '2fa'
		}
	});
	// the `acr` claim comes from this client scope
	const scopes = await api<{ id: string; name: string }[]>('GET', '/client-scopes');
	const acr = scopes.find((s) => s.name === 'acr');
	if (!acr) throw new Error('Client scope "acr" not found');
	const own = await api<{ id: string }[]>('GET', `/clients/${client.id}/default-client-scopes`);
	if (!own.some((s) => s.id === acr.id)) {
		await api('PUT', `/clients/${client.id}/default-client-scopes/${acr.id}`);
	}
	console.log(`two-factor sign-in required in realm ${realm}`);
}

await main().catch((error: unknown) => {
	console.error('Two-factor set-up failed:', error);
	process.exitCode = 1;
});
