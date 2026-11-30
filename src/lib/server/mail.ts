import { createTransport } from 'nodemailer';

export type MailConfig = {
	host: string;
	port: number;
	user?: string;
	password?: string;
	from: string;
};

export type Mail = { to: string; subject: string; text: string };

/**
 * SMTP settings from the environment: `SMTP_*`, or else the `KC_SMTP_*`
 * Keycloak already sends its mails with. Null without a host and a sender:
 * Daily then sends no email at all.
 */
export function mailConfig(env: Record<string, string | undefined>): MailConfig | null {
	const read = (name: string) =>
		(env[`SMTP_${name}`] || env[`KC_SMTP_${name}`])?.trim() || undefined;
	const host = read('HOST');
	const from = read('FROM');
	if (!host || !from) return null;
	const port = Number(read('PORT') ?? 587);
	return {
		host,
		port: Number.isInteger(port) && port > 0 ? port : 587,
		user: read('USER'),
		password: env.SMTP_PASSWORD || env.KC_SMTP_PASSWORD || undefined,
		from
	};
}

/** a sender over SMTP; port 465 speaks TLS at once, other ports upgrade with STARTTLS */
export function createMailer(config: MailConfig) {
	const transport = createTransport({
		host: config.host,
		port: config.port,
		secure: config.port === 465,
		requireTLS: config.port !== 465 && config.port !== 25,
		auth: config.user ? { user: config.user, pass: config.password ?? '' } : undefined
	});
	return async (mail: Mail) => {
		await transport.sendMail({ from: config.from, ...mail });
	};
}
