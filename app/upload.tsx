import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet, Alert, Platform, BackHandler } from "react-native";
import { useRouter } from "expo-router";
import { useShareIntentContext } from "expo-share-intent";
import type { ShareIntent } from "expo-share-intent";
import { colors } from "../src/theme";
import { getAlbums, getDomain, addRecentAlbum, getRecentAlbums } from "../src/store/storage";
import { performUpload } from "../src/services/upload";
import { UploadSheet } from "../src/components/UploadSheet";
import type { Album } from "../src/types";

export default function UploadScreen() {
	const router = useRouter();
	const { hasShareIntent, shareIntent, resetShareIntent } = useShareIntentContext();
	const [albums, setAlbums] = useState<Album[]>([]);
	const [recentAlbumUuids, setRecentAlbumUuids] = useState<string[]>([]);

	useEffect(() => {
		setAlbums(getAlbums());
		setRecentAlbumUuids(getRecentAlbums());
	}, []);

	const file = hasShareIntent ? extractFileInfo(shareIntent) : null;

	if (!file) {
		return (
			<View style={[styles.container, styles.center]}>
				<Text style={styles.emptyText}>No file shared</Text>
			</View>
		);
	}

	const handleUpload = (albumUuid: string | null, albumName: string | null) => {
		const domain = getDomain();
		if (!domain) {
			Alert.alert("Error", "Server not configured. Go to Settings first.");
			return;
		}

		// Track recent album selection
		if (albumUuid) {
			addRecentAlbum(albumUuid);
		}

		// Fire upload in background — notifications handle progress/completion
		performUpload({
			fileUri: file.uri,
			fileName: file.fileName,
			fileSize: file.fileSize ?? 0,
			fileType: file.mimeType,
			albumUuid: albumUuid ?? undefined,
			albumName: albumName ?? undefined,
		});

		resetShareIntent();

		// Minimize/close app so user returns to the app they shared from
		if (Platform.OS === "android") {
			BackHandler.exitApp();
		} else {
			if (router.canGoBack()) {
				router.back();
			} else {
				router.replace("/");
			}
		}
	};

	const handleCancel = () => {
		resetShareIntent();
		if (router.canGoBack()) {
			router.back();
		} else {
			router.replace("/");
		}
	};

	return (
		<View style={styles.container}>
			<UploadSheet
				file={file}
				albums={albums}
				recentAlbumUuids={recentAlbumUuids}
				onUpload={handleUpload}
				onCancel={handleCancel}
			/>
		</View>
	);
}

function extractFileInfo(intent: ShareIntent): {
	uri: string;
	mimeType: string;
	fileName: string;
	fileSize?: number;
} | null {
	// File/media shares
	if (intent.files && intent.files.length > 0) {
		const f = intent.files[0];
		return {
			uri: f.path,
			mimeType: f.mimeType || "application/octet-stream",
			fileName: f.fileName || "shared-file",
			fileSize: f.size ?? undefined,
		};
	}

	// Web URL shares
	if (intent.webUrl) {
		return {
			uri: intent.webUrl,
			mimeType: "text/plain",
			fileName: intent.webUrl.split("/").pop() || "shared-url",
		};
	}

	return null;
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
