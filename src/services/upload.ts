import * as Notifications from "expo-notifications";
import { uploadFile } from "../api/client";
import { addUploadHistoryItem, updateUploadHistoryItem, getDomain, getApiKey } from "../store/storage";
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

export async function performUpload(params: {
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

	const id = generateId();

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
	};

	addUploadHistoryItem(historyItem);

	const progressNotifId = await Notifications.scheduleNotificationAsync({
		identifier: `upload-${id}`,
		content: {
			title: "Uploading...",
			body: fileName,
		},
		trigger: null,
	});

	const maxRetries = 2;
	let lastError: Error | null = null;

	for (let attempt = 0; attempt <= maxRetries; attempt++) {
		try {
			const result = await uploadFile(domain, apiKey, fileUri, fileName, fileType, albumUuid);

			updateUploadHistoryItem(id, {
				status: "completed",
				url: result.url,
				thumb: result.thumb,
			});

			await Notifications.dismissNotificationAsync(progressNotifId);
			await Notifications.scheduleNotificationAsync({
				content: {
					title: "Upload complete",
					body: `${fileName} uploaded successfully`,
					data: { url: result.url },
				},
				trigger: null,
			});

			return {
				...historyItem,
				status: "completed",
				url: result.url,
				thumb: result.thumb,
			};
		} catch (err) {
			lastError = err instanceof Error ? err : new Error(String(err));
			if (attempt < maxRetries) {
				// Wait before retrying (exponential backoff)
				await new Promise((resolve) => setTimeout(resolve, 1000 * (attempt + 1)));
			}
		}
	}

	const errorMsg = lastError?.message ?? "Upload failed";

	updateUploadHistoryItem(id, {
		status: "failed",
		error: errorMsg,
	});

	await Notifications.dismissNotificationAsync(progressNotifId);
	await Notifications.scheduleNotificationAsync({
		content: {
			title: "Upload failed",
			body: `${fileName}: ${errorMsg}`,
		},
		trigger: null,
	});

	return { ...historyItem, status: "failed", error: errorMsg };
}
