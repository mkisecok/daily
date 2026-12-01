import { PUBLIC_PREVIEW } from '$app/env/public';
import { resolve } from '$app/paths';
import { createBrowserFiles, indexedDbBox } from './browser.js';
import { createHttpFiles } from './http.js';
import type { FileStore } from './types.js';

let store: (FileStore & { clear?: () => Promise<void> }) | undefined;

/** this browser's files in the public preview, the API everywhere else; browser only */
export function getFileStore(): FileStore & { clear?: () => Promise<void> } {
	store ??= PUBLIC_PREVIEW
		? createBrowserFiles(indexedDbBox())
		: createHttpFiles({
				list: (recordId) => resolve('/api/records/[id]/files', { id: recordId }),
				file: (id) => resolve('/api/files/[id]', { id })
			});
	return store;
}
