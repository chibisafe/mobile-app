import * as FileSystem from "expo-file-system/legacy";
import type { Album, ServerConfig, UploadedFile } from "../types";

function normalizeUrl(domain: string): string {
	let url = domain.trim();
	if (!url.startsWith("http://") && !url.startsWith("https://")) {
		url = `https://${url}`;
	}
	return url.replace(/\/+$/, "");
}

function headers(apiKey: string): Record<string, string> {
	return {
		"x-api-key": apiKey,
		Accept: "application/json",
	};
}

export async function testConnection(
	domain: string,
	apiKey: string,
): Promise<{ ok: boolean; config?: ServerConfig; error?: string }> {
	try {
		const base = normalizeUrl(domain);
		const res = await fetch(`${base}/api/settings`, {
			headers: headers(apiKey),
		});

		if (!res.ok) {
			const status = res.status;
			if (status === 401 || status === 403) {
				return { ok: false, error: "Invalid API key" };
			}
			return { ok: false, error: `Server error (${status})` };
		}

		const data = await res.json();
		return {
			ok: true,
			config: {
				domain: base,
				chunkSize: data.chunkSize,
				maxSize: data.maxSize,
				blockedExtensions: data.blockedExtensions,
			},
		};
	} catch (err) {
		return {
			ok: false,
			error: err instanceof Error ? err.message : "Connection failed",
		};
	}
}

export async function getAlbums(domain: string, apiKey: string): Promise<Album[]> {
	const base = normalizeUrl(domain);
	const res = await fetch(`${base}/api/albums?limit=1000`, {
		headers: headers(apiKey),
	});

	if (!res.ok) {
		throw new Error(`Failed to fetch albums (${res.status})`);
	}

	const data = await res.json();
	return (data.albums ?? data) as Album[];
}

export async function uploadFile(
	domain: string,
	apiKey: string,
	fileUri: string,
	fileName: string,
	fileType: string,
	albumUuid?: string,
): Promise<{ url: string; uuid?: string; thumb?: string }> {
	const base = normalizeUrl(domain);

	const uploadHeaders: Record<string, string> = {
		"x-api-key": apiKey,
		Accept: "application/json",
	};

	if (albumUuid) {
		uploadHeaders["albumuuid"] = albumUuid;
	}

	const uploadResult = await FileSystem.uploadAsync(`${base}/api/upload`, fileUri, {
		httpMethod: "POST",
		uploadType: FileSystem.FileSystemUploadType.MULTIPART,
		fieldName: "file",
		headers: uploadHeaders,
		parameters: {
			name: fileName,
		},
	});

	if (uploadResult.status < 200 || uploadResult.status >= 300) {
		let errorMsg = `Upload failed (${uploadResult.status})`;
		try {
			const body = JSON.parse(uploadResult.body);
			if (body.message) errorMsg = body.message;
		} catch {}
		throw new Error(errorMsg);
	}

	const body = JSON.parse(uploadResult.body);
	return {
		url: body.url,
		uuid: body.uuid,
		thumb: body.thumb,
	};
}

export async function getAllFiles(
	domain: string,
	apiKey: string,
	page: number = 1,
	limit: number = 50,
): Promise<{ files: UploadedFile[]; total: number }> {
	const base = normalizeUrl(domain);
	const res = await fetch(`${base}/api/files?page=${page}&limit=${limit}`, {
		headers: headers(apiKey),
	});

	if (!res.ok) {
		throw new Error(`Failed to fetch files (${res.status})`);
	}

	const data = await res.json();
	const files = (data.files ?? []).map(
		(f: Record<string, unknown>): UploadedFile => ({
			uuid: f.uuid as string,
			name: f.name as string,
			url: f.url as string,
			thumb: f.thumb as string | undefined,
			size: f.size as number,
			type: f.type as string,
			createdAt: f.createdAt as string,
		}),
	);

	return { files, total: data.count ?? files.length };
}

export async function getAlbumFiles(
	domain: string,
	apiKey: string,
	albumUuid: string,
	page: number = 1,
): Promise<{ files: UploadedFile[]; total: number }> {
	const base = normalizeUrl(domain);
	const res = await fetch(`${base}/api/album/${albumUuid}?page=${page}`, {
		headers: headers(apiKey),
	});

	if (!res.ok) {
		throw new Error(`Failed to fetch files (${res.status})`);
	}

	const data = await res.json();
	const files = (data.files ?? []).map(
		(f: Record<string, unknown>): UploadedFile => ({
			uuid: f.uuid as string,
			name: f.name as string,
			url: f.url as string,
			thumb: f.thumb as string | undefined,
			size: f.size as number,
			type: f.type as string,
			createdAt: f.createdAt as string,
			albumUuid,
		}),
	);

	return { files, total: data.count ?? files.length };
}
