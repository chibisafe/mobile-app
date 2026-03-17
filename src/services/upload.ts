import * as Notifications from "expo-notifications";
import * as FileSystem from "expo-file-system/legacy";
import {
	addUploadHistoryItem,
	updateUploadHistoryItem,
	getDomain,
	getApiKey,
	getServerConfig,
} from "../store/storage";
import type { UploadHistoryItem } from "../types";

Notifications.setNotificationHandler({
	handleNotification: async () => ({
		shouldShowBanner: true,
		shouldShowList: true,
		shouldPlaySound: false,
		shouldSetBadge: false,
	}),
});

function generateId(): string {
	return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function generateUuid(): string {
	return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
		const r = (Math.random() * 16) | 0;
		const v = c === "x" ? r : (r & 0x3) | 0x8;
		return v.toString(16);
	});
}

function normalizeUrl(domain: string): string {
	let url = domain.trim();
	if (!url.startsWith("http://") && !url.startsWith("https://")) {
		url = `https://${url}`;
	}
	return url.replace(/\/+$/, "");
}

const DEFAULT_CHUNK_SIZE = 90_000_000; // 90 MB
// Cap chunks to 10MB on mobile — RN's bridge can't handle 90MB base64 strings
const MOBILE_MAX_CHUNK_SIZE = 10_000_000;
const MAX_RETRIES = 2;
const MAX_CHUNK_RETRIES = 5; // More retries for chunks — temp files may need time to flush
const NOTIFICATION_THROTTLE_MS = 500;

const LOG_PREFIX = "[ChibiUpload]";

// ---------------------------------------------------------------------------
// XHR helpers
// ---------------------------------------------------------------------------

async function uploadFileViaXhr(
	url: string,
	fileUri: string,
	fileName: string,
	fileType: string,
	headers: Record<string, string>,
	onProgress: (loaded: number, total: number) => void,
): Promise<{ status: number; body: string }> {
	return new Promise((resolve, reject) => {
		const xhr = new XMLHttpRequest();
		xhr.open("POST", url);

		for (const [key, value] of Object.entries(headers)) {
			xhr.setRequestHeader(key, value);
		}

		xhr.upload.onprogress = (event: ProgressEvent) => {
			if (event.lengthComputable) {
				onProgress(event.loaded, event.total);
			}
		};

		xhr.onload = () => {
			resolve({ status: xhr.status, body: xhr.responseText });
		};

		xhr.onerror = () => {
			reject(new Error(`XHR network error (url=${url}, file=${fileUri})`));
		};

		xhr.ontimeout = () => {
			reject(new Error(`XHR timeout (url=${url})`));
		};

		const formData = new FormData();
		formData.append("file", {
			uri: fileUri,
			type: fileType,
			name: fileName,
		} as unknown as Blob);

		xhr.send(formData);
	});
}

function parseUploadResponse(body: string): { url: string; uuid?: string; thumb?: string } {
	const parsed = JSON.parse(body);
	if (!parsed.url) {
		throw new Error("No URL returned by the server");
	}
	return { url: parsed.url, uuid: parsed.uuid, thumb: parsed.thumb };
}

// ---------------------------------------------------------------------------
// Single file upload (no chunking)
// ---------------------------------------------------------------------------

async function uploadSingleFile(params: {
	base: string;
	apiKey: string;
	fileUri: string;
	fileName: string;
	fileType: string;
	albumUuid?: string;
	onProgress: (percent: number) => void;
}): Promise<{ url: string; uuid?: string; thumb?: string }> {
	const { base, apiKey, fileUri, fileName, fileType, albumUuid, onProgress } = params;

	const headers: Record<string, string> = {
		"x-api-key": apiKey,
		Accept: "application/json",
	};
	if (albumUuid) {
		headers["albumuuid"] = albumUuid;
	}

	let lastError: Error | null = null;

	for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
		try {
			console.log(LOG_PREFIX, `Single upload attempt ${attempt + 1}/${MAX_RETRIES + 1}: ${fileName}`);

			const result = await uploadFileViaXhr(
				`${base}/api/upload`,
				fileUri,
				fileName,
				fileType,
				headers,
				(loaded, total) => {
					const percent = Math.min(100, Math.round((loaded / total) * 100));
					onProgress(percent);
				},
			);

			console.log(LOG_PREFIX, `Single upload response: status=${result.status}`);

			if (result.status === 413) {
				throw new Error("Upload failed — file too large for server");
			}

			if (result.status < 200 || result.status >= 300) {
				let errorMsg = `Upload failed (${result.status})`;
				try {
					const body = JSON.parse(result.body);
					if (body.message) errorMsg = body.message;
				} catch {}
				throw new Error(errorMsg);
			}

			return parseUploadResponse(result.body);
		} catch (err) {
			lastError = err instanceof Error ? err : new Error(String(err));
			console.error(LOG_PREFIX, `Single upload error (attempt ${attempt + 1}):`, lastError.message);

			if (lastError.message.includes("413") || lastError.message.includes("too large")) {
				throw lastError;
			}

			if (attempt < MAX_RETRIES) {
				const delay = 1000 * (attempt + 1);
				console.log(LOG_PREFIX, `Retrying in ${delay}ms...`);
				await new Promise((r) => setTimeout(r, delay));
			}
		}
	}

	throw lastError ?? new Error("Upload failed");
}

// ---------------------------------------------------------------------------
// Chunked upload
// ---------------------------------------------------------------------------

async function performChunkedUpload(params: {
	base: string;
	apiKey: string;
	fileUri: string;
	fileName: string;
	fileSize: number;
	fileType: string;
	chunkSize: number;
	albumUuid?: string;
	notificationId: string;
	onProgress: (percent: number) => void;
}): Promise<{ url: string; uuid?: string; thumb?: string }> {
	const { base, apiKey, fileUri, fileName, fileSize, fileType, chunkSize, albumUuid, notificationId, onProgress } =
		params;
	const totalChunks = Math.ceil(fileSize / chunkSize);
	const chibiUuid = generateUuid();

	console.log(LOG_PREFIX, `Chunked upload: ${fileName} (${fileSize} bytes, ${totalChunks} chunks of ${chunkSize})`);
	console.log(LOG_PREFIX, `Source URI: ${fileUri}`);
	console.log(LOG_PREFIX, `Session UUID: ${chibiUuid}`);

	// Copy source file to cache to ensure a file:// URI that supports positional reads
	// (content:// URIs from pickers may not support random access)
	const cachedFileUri = `${FileSystem.cacheDirectory}upload_${chibiUuid}_source`;
	console.log(LOG_PREFIX, `Copying to cache: ${cachedFileUri}`);
	await FileSystem.copyAsync({ from: fileUri, to: cachedFileUri });

	const cachedInfo = await FileSystem.getInfoAsync(cachedFileUri);
	console.log(LOG_PREFIX, `Cached file info:`, JSON.stringify(cachedInfo));

	const chunkHeaders: Record<string, string> = {
		"x-api-key": apiKey,
		Accept: "application/json",
		"chibi-uuid": chibiUuid,
		"chibi-chunks-total": totalChunks.toString(),
	};

	if (albumUuid) {
		chunkHeaders["albumuuid"] = albumUuid;
	}

	// Track highest reported percent to never go backwards
	let highWaterMark = 0;

	const reportProgress = (percent: number, chunkIndex: number) => {
		if (percent <= highWaterMark) return;
		highWaterMark = percent;
		onProgress(percent);

		Notifications.scheduleNotificationAsync({
			identifier: notificationId,
			content: {
				title: `Uploading... ${percent}%`,
				body: `${fileName} (chunk ${chunkIndex}/${totalChunks})`,
			},
			trigger: null,
		});
	};

	let lastChunkBody = "";

	try {
		for (let chunkIndex = 1; chunkIndex <= totalChunks; chunkIndex++) {
			const offset = (chunkIndex - 1) * chunkSize;
			const length = Math.min(chunkSize, fileSize - offset);

			console.log(LOG_PREFIX, `Reading chunk ${chunkIndex}/${totalChunks}: offset=${offset}, length=${length}`);

			// Read chunk from cached source file as base64
			const base64Data = await FileSystem.readAsStringAsync(cachedFileUri, {
				encoding: FileSystem.EncodingType.Base64,
				position: offset,
				length,
			});

			// Write base64 data to temporary chunk file (writeAsStringAsync decodes base64 → binary)
			const tempChunkUri = `${FileSystem.cacheDirectory}chunk_${chibiUuid}_${chunkIndex}.bin`;
			await FileSystem.writeAsStringAsync(tempChunkUri, base64Data, {
				encoding: FileSystem.EncodingType.Base64,
			});

			const headers: Record<string, string> = {
				...chunkHeaders,
				"chibi-chunk-number": chunkIndex.toString(),
			};

			let lastError: Error | null = null;
			let chunkSucceeded = false;

			for (let attempt = 0; attempt <= MAX_CHUNK_RETRIES; attempt++) {
				try {
					console.log(LOG_PREFIX, `Uploading chunk ${chunkIndex}/${totalChunks} (attempt ${attempt + 1}/${MAX_CHUNK_RETRIES + 1})`);

					// Send file metadata on the last chunk — the server needs these
					// to finalize the file (prisma insert requires name, type, size)
					const parameters: Record<string, string> = {};
					if (chunkIndex === totalChunks) {
						parameters["name"] = fileName;
						parameters["type"] = fileType;
						parameters["size"] = fileSize.toString();
					}

					const result = await FileSystem.uploadAsync(`${base}/api/upload`, tempChunkUri, {
						httpMethod: "POST",
						uploadType: FileSystem.FileSystemUploadType.MULTIPART,
						fieldName: "file",
						headers,
						parameters,
					});

					console.log(LOG_PREFIX, `Chunk ${chunkIndex} response: status=${result.status}, body=${result.body.substring(0, 200)}`);

					if (result.status === 413) {
						throw new Error("Upload failed — file or chunk too large for server");
					}

					if (result.status < 200 || result.status >= 300) {
						let errorMsg = `Chunk ${chunkIndex} failed (${result.status})`;
						try {
							const body = JSON.parse(result.body);
							if (body.message) errorMsg = body.message;
						} catch {}
						throw new Error(errorMsg);
					}

					chunkSucceeded = true;
					lastChunkBody = result.body;
					break;
				} catch (err) {
					lastError = err instanceof Error ? err : new Error(String(err));
					console.error(LOG_PREFIX, `Chunk ${chunkIndex} error (attempt ${attempt + 1}):`, lastError.message);

					if (lastError.message.includes("413") || lastError.message.includes("too large")) {
						throw lastError;
					}

					if (attempt < MAX_CHUNK_RETRIES) {
						const delay = 1000 * (attempt + 1);
						console.log(LOG_PREFIX, `Retrying chunk ${chunkIndex} in ${delay}ms...`);
						await new Promise((r) => setTimeout(r, delay));
					}
				}
			}

			// Clean up temp chunk file
			await FileSystem.deleteAsync(tempChunkUri, { idempotent: true });

			if (!chunkSucceeded) {
				throw lastError ?? new Error(`Chunk ${chunkIndex} failed after ${MAX_CHUNK_RETRIES + 1} attempts`);
			}

			// Report progress at chunk level
			const percent = Math.min(99, Math.round((chunkIndex / totalChunks) * 100));
			reportProgress(percent, chunkIndex);

			// Last chunk response contains the final URL (server auto-processes)
			if (chunkIndex === totalChunks) {
				console.log(LOG_PREFIX, `All ${totalChunks} chunks uploaded. Parsing final response...`);
				try {
					const body = JSON.parse(lastChunkBody);
					console.log(LOG_PREFIX, `Upload complete: url=${body.url}`);
					return { url: body.url, uuid: body.uuid, thumb: body.thumb };
				} catch {
					throw new Error("Failed to parse final chunk response");
				}
			}

			console.log(LOG_PREFIX, `Chunk ${chunkIndex}/${totalChunks} uploaded successfully (${percent}%)`);
		}

		throw new Error("Chunked upload failed unexpectedly");
	} finally {
		// Clean up cached source file
		await FileSystem.deleteAsync(cachedFileUri, { idempotent: true });
	}
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Pre-create upload history items so they appear in the History screen immediately.
 * Call this before navigating away from the upload screen.
 */
export function preCreateUploadHistoryItems(params: {
	files: Array<{ fileName: string; fileSize: number; fileType: string }>;
	albumUuid?: string;
	albumName?: string;
}): string[] {
	const ids: string[] = [];
	for (const file of params.files) {
		const id = generateId();
		ids.push(id);
		addUploadHistoryItem({
			id,
			fileName: file.fileName,
			fileSize: file.fileSize,
			fileType: file.fileType,
			url: "",
			albumUuid: params.albumUuid,
			albumName: params.albumName,
			uploadedAt: new Date().toISOString(),
			status: "uploading",
			progress: 0,
		});
	}
	return ids;
}

export async function performUpload(params: {
	existingId?: string;
	fileUri: string;
	fileName: string;
	fileSize: number;
	fileType: string;
	albumUuid?: string;
	albumName?: string;
}): Promise<UploadHistoryItem> {
	const { fileUri, fileName, fileSize, fileType, albumUuid, albumName } = params;

	const domain = getDomain();
	const apiKey = await getApiKey();

	if (!domain || !apiKey) {
		throw new Error("Server not configured. Go to Settings to set up.");
	}

	const base = normalizeUrl(domain);

	// Use pre-created ID or generate new one
	const id = params.existingId ?? generateId();

	const historyItem: UploadHistoryItem = {
		id,
		fileName,
		fileSize,
		fileType,
		url: "",
		albumUuid,
		albumName,
		uploadedAt: new Date().toISOString(),
		status: "uploading",
		progress: 0,
	};

	// Only add to storage if not pre-created
	if (!params.existingId) {
		addUploadHistoryItem(historyItem);
	}

	const notificationId = `upload-${id}`;
	await Notifications.scheduleNotificationAsync({
		identifier: notificationId,
		content: {
			title: "Uploading...",
			body: fileName,
		},
		trigger: null,
	});

	// Monotonic progress handler — never goes backwards
	let highWaterMark = 0;
	let lastProgressWriteTime = 0;

	const handleProgress = (percent: number) => {
		if (percent <= highWaterMark) return;
		highWaterMark = percent;

		const now = Date.now();
		if (now - lastProgressWriteTime < NOTIFICATION_THROTTLE_MS) return;
		lastProgressWriteTime = now;

		updateUploadHistoryItem(id, { progress: percent });
	};

	try {
		const config = getServerConfig();
		const serverChunkSize = config?.chunkSize ?? DEFAULT_CHUNK_SIZE;
		const chunkSize = Math.min(serverChunkSize, MOBILE_MAX_CHUNK_SIZE);
		const totalChunks = Math.ceil(fileSize / chunkSize);

		console.log(LOG_PREFIX, `Starting upload: ${fileName} (${fileSize} bytes, chunks=${totalChunks})`);

		let result: { url: string; uuid?: string; thumb?: string };

		if (totalChunks <= 1) {
			result = await uploadSingleFile({
				base,
				apiKey,
				fileUri,
				fileName,
				fileType,
				albumUuid,
				onProgress: (percent) => {
					handleProgress(percent);

					Notifications.scheduleNotificationAsync({
						identifier: notificationId,
						content: {
							title: `Uploading... ${percent}%`,
							body: fileName,
						},
						trigger: null,
					});
				},
			});
		} else {
			result = await performChunkedUpload({
				base,
				apiKey,
				fileUri,
				fileName,
				fileSize,
				fileType,
				chunkSize,
				albumUuid,
				notificationId,
				onProgress: handleProgress,
			});
		}

		updateUploadHistoryItem(id, {
			status: "completed",
			url: result.url,
			thumb: result.thumb,
			progress: 100,
		});

		await Notifications.dismissNotificationAsync(notificationId);
		await Notifications.scheduleNotificationAsync({
			content: {
				title: "Upload complete",
				body: `${fileName} uploaded successfully`,
				data: { url: result.url },
			},
			trigger: null,
		});

		return { ...historyItem, status: "completed", url: result.url, thumb: result.thumb, progress: 100 };
	} catch (err) {
		const errorMsg = err instanceof Error ? err.message : "Upload failed";
		console.error(LOG_PREFIX, `Upload failed: ${fileName}:`, errorMsg);

		updateUploadHistoryItem(id, {
			status: "failed",
			error: errorMsg,
		});

		await Notifications.dismissNotificationAsync(notificationId);
		await Notifications.scheduleNotificationAsync({
			content: {
				title: "Upload failed",
				body: `${fileName}: ${errorMsg}`,
			},
			trigger: null,
		});

		return { ...historyItem, status: "failed", error: errorMsg };
	}
}
