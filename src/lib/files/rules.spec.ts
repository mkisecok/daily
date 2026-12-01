import { describe, expect, it } from 'vitest';
import { checkFile, cleanFileName, formatSize, MAX_BYTES } from './rules.js';

const bytes = (...values: number[]) => new Uint8Array([...values, ...new Array(16).fill(0x20)]);
const PDF = bytes(0x25, 0x50, 0x44, 0x46, 0x2d);
const ZIP = bytes(0x50, 0x4b, 0x03, 0x04);
const text = new TextEncoder().encode('Betreff: Auskunft\n\nHallo');

describe('which files Daily keeps', () => {
	it('takes a contract as PDF and serves it as PDF, whatever the browser claimed', () => {
		expect(checkFile('AVV Lohnbüro.pdf', 120_000, PDF)).toEqual({
			ok: true,
			type: 'application/pdf'
		});
		expect(checkFile('Freigabe.DOCX', 40_000, ZIP)).toMatchObject({ ok: true });
		expect(checkFile('Antwort.eml', text.length, text)).toEqual({
			ok: true,
			type: 'message/rfc822'
		});
	});

	it('refuses a file whose content is not what its name says', () => {
		expect(checkFile('rechnung.pdf', 5000, ZIP)).toEqual({ ok: false, problem: 'content' });
		expect(checkFile('notiz.txt', 5, new Uint8Array([0x4d, 0x5a, 0x00, 0x90, 0x00]))).toEqual({
			ok: false,
			problem: 'content'
		});
	});

	it('refuses programs, web pages, empty and oversized files', () => {
		expect(checkFile('setup.exe', 5000, PDF)).toEqual({ ok: false, problem: 'type' });
		expect(checkFile('seite.html', 5000, text)).toEqual({ ok: false, problem: 'type' });
		expect(checkFile('ohne-endung', 5000, PDF)).toEqual({ ok: false, problem: 'type' });
		expect(checkFile('leer.pdf', 0, PDF)).toEqual({ ok: false, problem: 'empty' });
		expect(checkFile('scan.pdf', MAX_BYTES + 1, PDF)).toEqual({ ok: false, problem: 'too-large' });
	});

	it('keeps only the name, without path or control characters', () => {
		expect(cleanFileName('C:\\Users\\dsb\\Vertrag.pdf')).toBe('Vertrag.pdf');
		expect(cleanFileName('../../etc/"passwd"\n.txt')).toBe('passwd.txt');
		expect(cleanFileName('a'.repeat(300) + '.pdf')).toHaveLength(200);
		expect(cleanFileName('a'.repeat(300) + '.pdf').endsWith('.pdf')).toBe(true);
	});

	it('shows sizes as people read them', () => {
		expect(formatSize(300, 'de')).toBe('1 KB');
		expect(formatSize(820 * 1024, 'de')).toBe('820 KB');
		expect(formatSize(3.4 * 1024 * 1024, 'de')).toBe('3,4 MB');
	});
});
