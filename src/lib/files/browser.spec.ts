import { describe, expect, it } from 'vitest';
import { createBrowserFiles, type FileBox, type Saved } from './browser.js';

function memoryBox(): FileBox {
	const map = new Map<string, Saved>();
	return {
		all: async () => [...map.values()],
		get: async (id) => map.get(id),
		put: async (saved) => void map.set(saved.meta.id, saved),
		delete: async (id) => void map.delete(id),
		clear: async () => map.clear()
	};
}

const pdf = (name: string) =>
	new File([new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x37])], name);

describe('evidence files in the preview', () => {
	let n = 0;
	const files = () =>
		createBrowserFiles(memoryBox(), {
			now: () => new Date(`2026-12-01T09:0${n}:00Z`),
			newId: () => `00000000-0000-4000-8000-${String(++n).padStart(12, '0')}` as const
		});

	it('keeps a file per entry with its checked type and fingerprint', async () => {
		const store = files();
		const added = await store.add('r1', pdf('Vertrag.pdf'));
		expect(added).toMatchObject({
			ok: true,
			value: { recordId: 'r1', name: 'Vertrag.pdf', type: 'application/pdf', size: 8 }
		});
		expect(added.ok && added.value.sha256).toMatch(/^[0-9a-f]{64}$/);
		await store.add('r2', pdf('Anderes.pdf'));
		expect((await store.list('r1')).map((f) => f.name)).toEqual(['Vertrag.pdf']);
		const [meta] = await store.list('r1');
		expect((await store.content(meta!))?.size).toBe(8);
	});

	it('refuses what the server refuses', async () => {
		const store = files();
		expect(await store.add('r1', new File(['MZ'], 'tool.exe'))).toEqual({
			ok: false,
			error: 'type'
		});
		expect(await store.add('r1', new File(['PK'], 'fake.pdf'))).toEqual({
			ok: false,
			error: 'content'
		});
	});

	it('removes a file and says so only once', async () => {
		const store = files();
		await store.add('r1', pdf('Scan.pdf'));
		const [meta] = await store.list('r1');
		expect(await store.remove(meta!)).toBe(true);
		expect(await store.remove(meta!)).toBe(false);
		expect(await store.list('r1')).toEqual([]);
	});
});
