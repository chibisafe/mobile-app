import type { FileInfo } from "../types";

let pendingFiles: FileInfo[] = [];

export function setPendingUploadFiles(files: FileInfo[]): void {
	pendingFiles = files;
}

export function getPendingUploadFiles(): FileInfo[] {
	return pendingFiles;
}

export function clearPendingUploadFiles(): void {
	pendingFiles = [];
}
