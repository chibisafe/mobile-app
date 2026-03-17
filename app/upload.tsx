import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet, Alert, Platform, BackHandler } from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import { useShareIntentContext } from "expo-share-intent";
import type { ShareIntent } from "expo-share-intent";
import { colors } from "../src/theme";
import { getAlbums, getDomain, addRecentAlbum, getRecentAlbums } from "../src/store/storage";
import { performUpload, preCreateUploadHistoryItems } from "../src/services/upload";
import { UploadSheet } from "../src/components/UploadSheet";
import { getPendingUploadFiles, clearPendingUploadFiles } from "../src/store/pendingUpload";
import type { Album, FileInfo } from "../src/types";

function extractShareIntentFiles(intent: ShareIntent): FileInfo[] {
	// File/media shares
	if (intent.files && intent.files.length > 0) {
		const f = intent.files[0];
		return [
			{
				uri: f.path,
				mimeType: f.mimeType || "application/octet-stream",
				fileName: f.fileName || "shared-file",
				fileSize: f.size ?? 0,
			},
		];
	}

	// Web URL shares
	if (intent.webUrl) {
		return [
			{
				uri: intent.webUrl,
				mimeType: "text/plain",
				fileName: intent.webUrl.split("/").pop() || "shared-url",
				fileSize: 0,
			},
		];
	}

	return [];
}

export default function UploadScreen() {
	const router = useRouter();
	const { source } = useLocalSearchParams<{ source?: string }>();
	const { hasShareIntent, shareIntent, resetShareIntent } = useShareIntentContext();
	const [albums, setAlbums] = useState<Album[]>([]);
	const [recentAlbumUuids, setRecentAlbumUuids] = useState<string[]>([]);

	// Initialize picker files synchronously to avoid empty-state flash
	const [files, setFiles] = useState<FileInfo[]>(() => {
		if (source === "picker") {
			const pending = getPendingUploadFiles();
			clearPendingUploadFiles();
			return pending;
		}
		return [];
	});

	useEffect(() => {
		setAlbums(getAlbums());
		setRecentAlbumUuids(getRecentAlbums());
	}, []);

	useEffect(() => {
		if (source !== "picker" && hasShareIntent) {
			setFiles(extractShareIntentFiles(shareIntent));
		}
	}, [hasShareIntent, shareIntent, source]);

	const isShareMode = source !== "picker";

	if (files.length === 0) {
		return (
			<View style={[styles.container, styles.center]}>
				<Text style={styles.emptyText}>No file shared</Text>
			</View>
		);
	}

	const handleUpload = (uploadFiles: FileInfo[], albumUuid: string | null, albumName: string | null) => {
		const domain = getDomain();
		if (!domain) {
			Alert.alert("Error", "Server not configured. Go to Settings first.");
			return;
		}

		// Track recent album selection
		if (albumUuid) {
			addRecentAlbum(albumUuid);
		}

		// Pre-create history items so they appear immediately in History tab
		const ids = preCreateUploadHistoryItems({
			files: uploadFiles.map((f) => ({
				fileName: f.fileName,
				fileSize: f.fileSize,
				fileType: f.mimeType,
			})),
			albumUuid: albumUuid ?? undefined,
			albumName: albumName ?? undefined,
		});

		// Fire sequential uploads in background — each awaits the previous to avoid
		// saturating bandwidth and overlapping chunked upload state
		(async () => {
			for (let i = 0; i < uploadFiles.length; i++) {
				const file = uploadFiles[i];
				await performUpload({
					existingId: ids[i],
					fileUri: file.uri,
					fileName: file.fileName,
					fileSize: file.fileSize,
					fileType: file.mimeType,
					albumUuid: albumUuid ?? undefined,
					albumName: albumName ?? undefined,
				});
			}
		})();

		if (isShareMode) {
			resetShareIntent();
			// Share mode: minimize/close app so user returns to the app they shared from
			if (Platform.OS === "android") {
				BackHandler.exitApp();
			} else if (router.canGoBack()) {
				router.back();
			} else {
				router.replace("/");
			}
		} else {
			// Picker mode: navigate to History tab to show upload progress
			router.replace("/");
		}
	};

	const handleCancel = () => {
		if (isShareMode) {
			resetShareIntent();
		}
		if (router.canGoBack()) {
			router.back();
		} else {
			router.replace("/");
		}
	};

	return (
		<View style={styles.container}>
			<UploadSheet
				files={files}
				albums={albums}
				recentAlbumUuids={recentAlbumUuids}
				onUpload={handleUpload}
				onCancel={handleCancel}
			/>
		</View>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
		backgroundColor: colors.background,
	},
	center: {
		justifyContent: "center",
		alignItems: "center",
	},
	emptyText: {
		color: colors.textMuted,
		fontSize: 16,
	},
});
