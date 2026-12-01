import type { FileProblem } from './rules.js';

/** an evidence file on an entry, without its content */
export type FileMeta = {
	id: string;
	recordId: string;
	name: string;
	type: string;
	size: number;
	/** hex SHA-256 of the content */
	sha256: string;
	createdAt: string;
	/** who filed it; null in the preview or once the user is deleted */
	author: string | null;
};

export type FileError = FileProblem | 'not-found' | 'archived' | 'full' | 'storage';

/** evidence files, on the server (`/api/records/:id/files`) or in this browser (the preview) */
export interface FileStore {
	list(recordId: string): Promise<FileMeta[]>;
	add(
		recordId: string,
		file: File
	): Promise<{ ok: true; value: FileMeta } | { ok: false; error: FileError }>;
	/** the content, for download */
	content(file: FileMeta): Promise<Blob | null>;
	remove(file: FileMeta): Promise<boolean>;
}
