import type { FileError, FileMeta, FileStore } from './types.js';

export type FileUrls = { list: (recordId: string) => string; file: (id: string) => string };

/** the full app's evidence files, through `/api/records/:id/files` and `/api/files/:id` */
export function createHttpFiles(urls: FileUrls, fetchFn: typeof fetch = fetch): FileStore {
	return {
		async list(recordId) {
			const response = await fetchFn(urls.list(recordId), {
				headers: { accept: 'application/json' }
			});
			if (!response.ok) throw new Error(`files of ${recordId} failed with ${response.status}`);
			return (await response.json()) as FileMeta[];
		},

		async add(recordId, file) {
			const form = new FormData();
			form.set('file', file);
			const response = await fetchFn(urls.list(recordId), { method: 'POST', body: form });
			const payload = (await response.json().catch(() => null)) as
				FileMeta | { error: FileError } | null;
			if (response.ok && payload && 'id' in payload) return { ok: true, value: payload };
			if (payload && 'error' in payload) return { ok: false, error: payload.error };
			throw new Error(`upload failed with ${response.status}`);
		},

		async content(file) {
			const response = await fetchFn(urls.file(file.id));
			return response.ok ? response.blob() : null;
		},

		async remove(file) {
			const response = await fetchFn(urls.file(file.id), { method: 'DELETE' });
			return response.ok;
		}
	};
}
