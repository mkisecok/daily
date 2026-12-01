import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
	DATABASE_URL: { description: 'Postgres connection string for the daily database.' },
	KEYCLOAK_ISSUER: {
		description: 'OIDC issuer URL of the Keycloak realm, e.g. https://auth.dai-ly.de/realms/daily'
	},
	KEYCLOAK_CLIENT_ID: { description: 'Keycloak client id of the web app.' },
	KEYCLOAK_CLIENT_SECRET: { description: 'Keycloak client secret of the web app.' },
	APP_ORIGIN: {
		description: 'Public origin of this app, used for OIDC redirect URIs.',
		schema: (value) => {
			if (!value || !/^https?:\/\//.test(value)) throw new Error('APP_ORIGIN must be an origin');
			return value.replace(/\/$/, '');
		}
	},
	AI_URL: {
		description:
			'Chat completions URL of an OpenAI-compatible model endpoint, hosted in the EU. Empty: no AI features.',
		schema: (value) => value || undefined
	},
	AI_MODEL: {
		description: 'Model name sent to AI_URL.',
		schema: (value) => value || undefined
	},
	AI_KEY: {
		description: 'Bearer token for AI_URL; empty for a gateway without one.',
		schema: (value) => value || undefined
	},
	SMTP_HOST: {
		description:
			"SMTP server for Daily's weekly email; empty: Keycloak's KC_SMTP_HOST is used, or no email.",
		schema: (value) => value || undefined
	},
	SMTP_FROM: {
		description: 'Sender address of the weekly email; empty: KC_SMTP_FROM.',
		schema: (value) => value || undefined
	},
	KC_SMTP_HOST: {
		description: 'SMTP server Keycloak sends with; the weekly email falls back to it.',
		schema: (value) => value || undefined
	},
	KC_SMTP_FROM: {
		description: 'Sender address Keycloak uses; the weekly email falls back to it.',
		schema: (value) => value || undefined
	},
	SMTP_PORT: {
		description: "SMTP port for Daily's mails; empty: KC_SMTP_PORT, or 587.",
		schema: (value) => value || undefined
	},
	SMTP_USER: {
		description: 'SMTP user; empty: KC_SMTP_USER.',
		schema: (value) => value || undefined
	},
	SMTP_PASSWORD: {
		description: 'SMTP password; empty: KC_SMTP_PASSWORD.',
		schema: (value) => value || undefined
	},
	KC_SMTP_PORT: {
		description: 'SMTP port Keycloak uses; Daily falls back to it.',
		schema: (value) => value || undefined
	},
	KC_SMTP_USER: {
		description: 'SMTP user Keycloak uses; Daily falls back to it.',
		schema: (value) => value || undefined
	},
	KC_SMTP_PASSWORD: {
		description: 'SMTP password Keycloak uses; Daily falls back to it.',
		schema: (value) => value || undefined
	},
	PUBLIC_PREVIEW: {
		public: true,
		static: true,
		description:
			'Build the public static preview: every page prerendered, no database, no sign-in (GitHub Pages).',
		schema: (value) => value === '1' || value === 'true'
	},
	PUBLIC_BASE_PATH: {
		public: true,
		static: true,
		description: 'Path prefix the site is served under, e.g. /daily. Empty for a domain root.',
		schema: (value) => (value ?? '').replace(/\/$/, '')
	}
});
