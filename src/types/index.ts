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
	progress?: number;
}

export interface ServerConfig {
	domain: string;
	chunkSize?: number;
	maxSize?: number;
	blockedExtensions?: string[];
}

export interface FileInfo {
	uri: string;
	mimeType: string;
	fileName: string;
	fileSize: number;
}
