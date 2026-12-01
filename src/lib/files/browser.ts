import { checkFile, cleanFileName, MAX_FILES } from './rules.js';
import type { FileMeta, FileStore } from './types.js';

/** where the preview keeps a file and its description */
export type Saved = { meta: FileMeta; blob: Blob };

/** a key-value box for files: IndexedDB in the browser, a map in tests */
export type FileBox = {
	all(): Promise<Saved[]>;
	get(id: string): Promise<Saved | undefined>;
	put(saved: Saved): Promise<void>;
	delete(id: string): Promise<void>;
	clear(): Promise<void>;
};

const DB = 'daily.files';
const STORE = 'files';

function request<T>(req: IDBRequest<T>): Promise<T> {
	return new Promise((resolve, reject) => {
		req.onsuccess = () => resolve(req.result);
		req.onerror = () => reject(req.error);
	});
}

/** IndexedDB, which holds files far larger than localStorage could */
export function indexedDbBox(factory: IDBFactory = indexedDB): FileBox {
	let opened: Promise<IDBDatabase> | undefined;
	const open = () =>
		(opened ??= new Promise((resolve, reject) => {
			const req = factory.open(DB, 1);
			req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'meta.id' });
			req.onsuccess = () => resolve(req.result);
			req.onerror = () => reject(req.error);
		}));
	const run = async <T>(mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest<T>) =>
		request(work((await open()).transaction(STORE, mode).objectStore(STORE)));
	return {
		all: () => run('readonly', (s) => s.getAll() as IDBRequest<Saved[]>),
		get: (id) => run('readonly', (s) => s.get(id) as IDBRequest<Saved | undefined>),
		put: async (saved) => void (await run('readwrite', (s) => s.put(saved))),
		delete: async (id) => void (await run('readwrite', (s) => s.delete(id))),
		clear: async () => void (await run('readwrite', (s) => s.clear()))
	};
}

async function sha256(blob: Blob): Promise<string> {
	const digest = await crypto.subtle.digest('SHA-256', await blob.arrayBuffer());
	return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * the preview's evidence files: in this browser only, checked by the same
 * rules as on the server. Whether the entry exists is the page's concern.
 */
export function createBrowserFiles(
	box: FileBox,
	{ now = () => new Date(), newId = () => crypto.randomUUID() } = {}
): FileStore & { clear(): Promise<void> } {
	return {
		async list(recordId) {
			return (await box.all())
				.map((saved) => saved.meta)
				.filter((meta) => meta.recordId === recordId)
				.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
		},

		async add(recordId, file) {
			const name = cleanFileName(file.name);
			const head = new Uint8Array(await file.slice(0, 8192).arrayBuffer());
			const check = checkFile(name, file.size, head);
			if (!check.ok) return { ok: false, error: check.problem };
			if ((await this.list(recordId)).length >= MAX_FILES) return { ok: false, error: 'full' };
			const meta: FileMeta = {
				id: newId(),
				recordId,
				name,
				type: check.type,
				size: file.size,
				sha256: await sha256(file),
				createdAt: now().toISOString(),
				author: null
			};
			try {
				await box.put({ meta, blob: new Blob([file], { type: check.type }) });
			} catch {
				// the browser's storage is full or blocked
				return { ok: false, error: 'storage' };
			}
			return { ok: true, value: meta };
		},

		async content(file) {
			return (await box.get(file.id))?.blob ?? null;
		},

		async remove(file) {
			if (!(await box.get(file.id))) return false;
			await box.delete(file.id);
			return true;
		},

		clear: () => box.clear()
	};
}
