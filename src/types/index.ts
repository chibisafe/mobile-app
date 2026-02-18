export interface Album {
	uuid: string;
	name: string;
	description?: string;
	nsfw: boolean;
	count: number;
	createdAt: string;
}

export interface UploadedFile {
	uuid: string;
	name: string;
	url: string;
	thumb?: string;
	size: number;
	type: string;
	createdAt: string;
	albumUuid?: string;
	albumName?: string;
}

export interface UploadHistoryItem {
	id: string;
	fileName: string;
	fileSize: number;
	fileType: string;
	url: string;
	thumb?: string;
	albumUuid?: string;
	albumName?: string;
	uploadedAt: string;
	status: "uploading" | "completed" | "failed";
	error?: string;
}

export interface ServerConfig {
	domain: string;
	chunkSize?: number;
	maxSize?: number;
	blockedExtensions?: string[];
}

export interface ShareIntentFile {
	uri: string;
	mimeType: string;
	fileName: string;
	fileSize?: number;
}
