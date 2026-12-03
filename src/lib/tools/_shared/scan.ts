import type { LegalBasis, Localized } from '../types.js';

const L = (de: string, en: string): Localized => ({ de, en });

export type Category = 'geheimnis' | 'personenbezug';

export type Rule = {
	id: string;
	category: Category;
	label: Localized;
	pattern: RegExp;
	/** further check on a match, e.g. a checksum, to cut false positives */
	valid?: (match: string) => boolean;
	/** secrets are shown masked */
	mask?: boolean;
	cite: LegalBasis;
};

export type SourceFile = { path: string; content: string };

export type Finding = {
	rule: Rule;
	path: string;
	line: number;
	excerpt: string;
};

/** IBAN checksum (ISO 13616, mod 97) */
export function validIban(raw: string): boolean {
	const iban = raw.replace(/\s/g, '').toUpperCase();
	if (iban.length < 15 || iban.length > 34) return false;
	const digits = (iban.slice(4) + iban.slice(0, 4)).replace(/[A-Z]/g, (c) =>
		String(c.charCodeAt(0) - 55)
	);
	let rest = 0;
	for (const d of digits) rest = (rest * 10 + Number(d)) % 97;
	return rest === 1;
}

/** card number checksum (Luhn) for 13 to 19 digits */
export function validCard(raw: string): boolean {
	const digits = raw.replace(/[ -]/g, '');
	if (!/^\d{13,19}$/.test(digits) || /^(\d)\1+$/.test(digits)) return false;
	let sum = 0;
	for (let i = 0; i < digits.length; i++) {
		let d = Number(digits[digits.length - 1 - i]);
		if (i % 2 === 1) {
			d *= 2;
			if (d > 9) d -= 9;
		}
		sum += d;
	}
	return sum % 10 === 0;
}

const PLACEHOLDER =
	/(changeme|example|your[-_]|xxx|<|\$\{|process\.env|import\.meta|dummy|placeholder|test)/i;
const EXAMPLE_MAIL = /@(example\.(com|org|net)|[\w-]+\.(test|invalid|local|localhost|example))$/i;

const ART32: LegalBasis = { law: 'DSGVO', ref: 'Art. 32 Abs. 1' };
const ART25: LegalBasis = { law: 'DSGVO', ref: 'Art. 25' };

export const RULES: Rule[] = [
	{
		id: 'private-key',
		category: 'geheimnis',
		label: L('Privater Schlüssel', 'Private key'),
		pattern: /-----BEGIN (?:RSA |EC |DSA |OPENSSH |PGP )?PRIVATE KEY-----/g,
		mask: true,
		cite: ART32
	},
	{
		id: 'aws-key',
		category: 'geheimnis',
		label: L('AWS-Zugangsschlüssel', 'AWS access key'),
		pattern: /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/g,
		mask: true,
		cite: ART32
	},
	{
		id: 'github-token',
		category: 'geheimnis',
		label: L('GitHub-Token', 'GitHub token'),
		pattern: /\bgh[pousr]_[A-Za-z0-9]{36,}\b/g,
		mask: true,
		cite: ART32
	},
	{
		id: 'slack-token',
		category: 'geheimnis',
		label: L('Slack-Token', 'Slack token'),
		pattern: /\bxox[abprs]-[A-Za-z0-9-]{10,}\b/g,
		mask: true,
		cite: ART32
	},
	{
		id: 'stripe-key',
		category: 'geheimnis',
		label: L('Stripe-Schlüssel (live)', 'Stripe key (live)'),
		pattern: /\b[rs]k_live_[A-Za-z0-9]{16,}\b/g,
		mask: true,
		cite: ART32
	},
	{
		id: 'google-key',
		category: 'geheimnis',
		label: L('Google-API-Schlüssel', 'Google API key'),
		pattern: /\bAIza[0-9A-Za-z_-]{35}\b/g,
		mask: true,
		cite: ART32
	},
	{
		id: 'anthropic-key',
		category: 'geheimnis',
		label: L('Anthropic-API-Schlüssel', 'Anthropic API key'),
		pattern: /\bsk-ant-[A-Za-z0-9_-]{20,}/g,
		mask: true,
		cite: ART32
	},
	{
		id: 'openai-key',
		category: 'geheimnis',
		label: L('OpenAI-API-Schlüssel', 'OpenAI API key'),
		pattern: /\bsk-(?:proj-)?(?!ant-)[A-Za-z0-9_-]{32,}/g,
		mask: true,
		cite: ART32
	},
	{
		id: 'assigned-secret',
		category: 'geheimnis',
		label: L('Passwort oder Schlüssel im Code', 'Password or key in code'),
		pattern:
			/\b(?:api[_-]?key|secret|passw(?:or)?d|pwd|token|client[_-]?secret)["']?\s*[:=]\s*["']([^"'\s]{8,})["']/gi,
		valid: (match) => !PLACEHOLDER.test(match),
		mask: true,
		cite: ART32
	},
	{
		id: 'email',
		category: 'personenbezug',
		label: L('E-Mail-Adresse', 'Email address'),
		pattern: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
		valid: (match) =>
			!EXAMPLE_MAIL.test(match) &&
			!/^(noreply|no-reply|info|kontakt|contact|support)@/i.test(match),
		cite: ART25
	},
	{
		id: 'iban',
		category: 'personenbezug',
		label: L('IBAN', 'IBAN'),
		pattern: /\b[A-Z]{2}\d{2}(?: ?[A-Z0-9]{4}){3,7}(?: ?[A-Z0-9]{1,4})?\b/g,
		valid: validIban,
		mask: true,
		cite: ART25
	},
	{
		id: 'card',
		category: 'personenbezug',
		label: L('Kartennummer', 'Card number'),
		pattern: /\b(?:\d[ -]?){12,18}\d\b/g,
		valid: validCard,
		mask: true,
		cite: ART25
	},
	{
		id: 'phone',
		category: 'personenbezug',
		label: L('Telefonnummer (DE)', 'Phone number (DE)'),
		pattern: /(?:\+49|\b0049)[ -]?\(?\d{2,5}\)?[ /-]?\d{3,8}(?:[ -]?\d{1,5})?\b/g,
		cite: ART25
	}
];

function maskValue(value: string): string {
	return value.length <= 6 ? '••••' : `${value.slice(0, 4)}…${'•'.repeat(4)}`;
}

/** every rule on every line; secrets and financial numbers are masked in the excerpt */
export function scan(files: SourceFile[]): Finding[] {
	const findings: Finding[] = [];
	for (const file of files) {
		const lines = file.content.split(/\r?\n/);
		lines.forEach((text, index) => {
			for (const rule of RULES) {
				rule.pattern.lastIndex = 0;
				for (const match of text.matchAll(rule.pattern)) {
					if (rule.valid && !rule.valid(match[0])) continue;
					const value = match[1] ?? match[0];
					const excerpt = rule.mask ? text.replace(value, maskValue(value)) : text;
					findings.push({
						rule,
						path: file.path,
						line: index + 1,
						excerpt: excerpt.trim().slice(0, 160)
					});
				}
			}
		});
	}
	return findings;
}
