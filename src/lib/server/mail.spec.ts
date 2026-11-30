import { describe, expect, it } from 'vitest';
import { mailConfig } from './mail.js';

describe('mail settings', () => {
	it('sends nothing without a host and a sender', () => {
		expect(mailConfig({})).toBeNull();
		expect(mailConfig({ SMTP_HOST: 'smtp.example.de' })).toBeNull();
	});

	it("falls back to Keycloak's SMTP settings", () => {
		expect(
			mailConfig({
				KC_SMTP_HOST: 'smtp.example.de',
				KC_SMTP_FROM: 'no-reply@example.de',
				KC_SMTP_USER: 'daily',
				KC_SMTP_PASSWORD: 'secret'
			})
		).toEqual({
			host: 'smtp.example.de',
			port: 587,
			user: 'daily',
			password: 'secret',
			from: 'no-reply@example.de'
		});
	});

	it('prefers its own settings and ignores a port that is none', () => {
		expect(
			mailConfig({
				SMTP_HOST: 'mail.daily.de',
				KC_SMTP_HOST: 'smtp.example.de',
				SMTP_FROM: 'wochenbericht@daily.de',
				SMTP_PORT: 'abc'
			})
		).toMatchObject({ host: 'mail.daily.de', port: 587, from: 'wochenbericht@daily.de' });
	});
});
