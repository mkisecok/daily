/**
 * evidence files on an entry: contracts, signed forms, screenshots. What
 * may be stored is decided here, the same in the browser and on the server.
 */

/** the largest file Daily keeps; larger evidence belongs in the client's own storage */
export const MAX_BYTES = 10 * 1024 * 1024;

/** files per entry; more is a folder, not a piece of evidence */
export const MAX_FILES = 50;

type Kind = {
	type: string;
	magic?: 'pdf' | 'png' | 'jpeg' | 'gif' | 'webp' | 'zip' | 'ole' | 'text';
};

/** the file types an officer files as evidence, by extension, with the signature their content must have */
const KINDS: Record<string, Kind> = {
	pdf: { type: 'application/pdf', magic: 'pdf' },
	png: { type: 'image/png', magic: 'png' },
	jpg: { type: 'image/jpeg', magic: 'jpeg' },
	jpeg: { type: 'image/jpeg', magic: 'jpeg' },
	gif: { type: 'image/gif', magic: 'gif' },
	webp: { type: 'image/webp', magic: 'webp' },
	docx: {
		type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
		magic: 'zip'
	},
	xlsx: { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', magic: 'zip' },
	pptx: {
		type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
		magic: 'zip'
	},
	odt: { type: 'application/vnd.oasis.opendocument.text', magic: 'zip' },
	ods: { type: 'application/vnd.oasis.opendocument.spreadsheet', magic: 'zip' },
	doc: { type: 'application/msword', magic: 'ole' },
	xls: { type: 'application/vnd.ms-excel', magic: 'ole' },
	msg: { type: 'application/vnd.ms-outlook', magic: 'ole' },
	eml: { type: 'message/rfc822', magic: 'text' },
	txt: { type: 'text/plain', magic: 'text' },
	csv: { type: 'text/csv', magic: 'text' }
};

/** the extensions the file picker offers */
export const ACCEPT = Object.keys(KINDS)
	.map((ext) => `.${ext}`)
	.join(',');

export type FileProblem = 'empty' | 'too-large' | 'type' | 'content';

function startsWith(bytes: Uint8Array, ...signature: number[]): boolean {
	return signature.every((byte, i) => bytes[i] === byte);
}

function matches(magic: Kind['magic'], bytes: Uint8Array): boolean {
	switch (magic) {
		case 'pdf':
			return startsWith(bytes, 0x25, 0x50, 0x44, 0x46); // %PDF
		case 'png':
			return startsWith(bytes, 0x89, 0x50, 0x4e, 0x47);
		case 'jpeg':
			return startsWith(bytes, 0xff, 0xd8, 0xff);
		case 'gif':
			return startsWith(bytes, 0x47, 0x49, 0x46, 0x38);
		case 'webp':
			return startsWith(bytes, 0x52, 0x49, 0x46, 0x46) && bytes[8] === 0x57 && bytes[9] === 0x45;
		case 'zip':
			return startsWith(bytes, 0x50, 0x4b, 0x03, 0x04);
		case 'ole':
			return startsWith(bytes, 0xd0, 0xcf, 0x11, 0xe0);
		case 'text':
			// text has no signature; it has no NUL bytes in its first kilobytes
			return !bytes.subarray(0, 8192).includes(0);
		default:
			return false;
	}
}

/** the name as shown and offered on download: no path, no control characters, at most 200 characters */
export function cleanFileName(name: string): string {
	const base = name.split(/[\\/]/).pop() ?? '';
	// eslint-disable-next-line no-control-regex
	const clean = base.replace(/[\u0000-\u001f\u007f"]/g, '').trim();
	if (clean.length <= 200) return clean || 'datei';
	const dot = clean.lastIndexOf('.');
	const ext = dot > 0 && clean.length - dot <= 8 ? clean.slice(dot) : '';
	return clean.slice(0, 200 - ext.length) + ext;
}

/**
 * whether a file may be stored, and the type Daily serves it with: decided
 * by its extension and confirmed by its first bytes, never by the type the
 * browser claims. Its start is enough: `head` is at least the first 8 KB.
 */
export function checkFile(
	name: string,
	size: number,
	head: Uint8Array
): { ok: true; type: string } | { ok: false; problem: FileProblem } {
	if (size === 0) return { ok: false, problem: 'empty' };
	if (size > MAX_BYTES) return { ok: false, problem: 'too-large' };
	const ext = name.toLowerCase().split('.').pop() ?? '';
	const kind = name.includes('.') ? KINDS[ext] : undefined;
	if (!kind) return { ok: false, problem: 'type' };
	if (!matches(kind.magic, head)) return { ok: false, problem: 'content' };
	return { ok: true, type: kind.type };
}

/** a size as people read it: "820 KB", "3,4 MB" */
export function formatSize(bytes: number, locale: string): string {
	const number = (value: number, digits: number) =>
		value.toLocaleString(locale === 'en' ? 'en-GB' : 'de-DE', { maximumFractionDigits: digits });
	if (bytes < 1024 * 1024) return `${number(Math.max(1, Math.round(bytes / 1024)), 0)} KB`;
	return `${number(bytes / (1024 * 1024), 1)} MB`;
}
