import {
	KC_SMTP_FROM,
	KC_SMTP_HOST,
	KC_SMTP_PASSWORD,
	KC_SMTP_PORT,
	KC_SMTP_USER,
	SMTP_FROM,
	SMTP_HOST,
	SMTP_PASSWORD,
	SMTP_PORT,
	SMTP_USER
} from '$app/env/private';
import { createMailer, mailConfig } from './mail.js';

/** this deployment's SMTP settings; null when it sends no email */
export const appMailConfig = mailConfig({
	SMTP_HOST,
	SMTP_FROM,
	SMTP_PORT,
	SMTP_USER,
	SMTP_PASSWORD,
	KC_SMTP_HOST,
	KC_SMTP_FROM,
	KC_SMTP_PORT,
	KC_SMTP_USER,
	KC_SMTP_PASSWORD
});

/** sends one email from the app, or null when the deployment sends none */
export const sendMail = appMailConfig ? createMailer(appMailConfig) : null;
