import React, { useState } from "react";
import { View, Text, StyleSheet, Pressable, SafeAreaView } from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { colors, spacing, borderRadius } from "../theme";
import { AlbumPicker } from "./AlbumPicker";
import type { Album } from "../types";

interface SharedFile {
	uri: string;
	mimeType: string;
	fileName: string;
	fileSize?: number;
}

interface Props {
	file: SharedFile;
	albums: Album[];
	recentAlbumUuids: string[];
	onUpload: (albumUuid: string | null, albumName: string | null) => void;
	onCancel: () => void;
}

function formatFileSize(bytes: number): string {
	if (bytes < 1024) return `${bytes} B`;
	if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
	return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function UploadSheet({ file, albums, recentAlbumUuids, onUpload, onCancel }: Props) {
	const [selectedAlbum, setSelectedAlbum] = useState<string | null>(null);
	const isImage = file.mimeType?.startsWith("image/");
	const isVideo = file.mimeType?.startsWith("video/");

	const handleUpload = () => {
		const album = albums.find((a) => a.uuid === selectedAlbum);
		onUpload(selectedAlbum, album?.name ?? null);
	};

	return (
		<SafeAreaView style={styles.container}>
			{/* Header */}
			<View style={styles.header}>
				<Pressable onPress={onCancel} style={styles.cancelButton}>
					<Ionicons name="close" size={24} color={colors.textMuted} />
				</Pressable>
				<Text style={styles.title}>Upload File</Text>
				<View style={{ width: 40 }} />
			</View>

			{/* File preview */}
			{isImage ? (
				<Image source={{ uri: file.uri }} style={styles.previewImage} contentFit="contain" />
			) : (
				<View style={styles.previewPlaceholder}>
					<Ionicons name={isVideo ? "videocam" : "document"} size={48} color={colors.textMuted} />
				</View>
			)}

			{/* File info */}
			<View style={styles.fileInfo}>
				<Text style={styles.fileName} numberOfLines={2}>
					{file.fileName}
				</Text>
				{file.fileSize != null && <Text style={styles.fileSize}>{formatFileSize(file.fileSize)}</Text>}
			</View>

			{/* Album picker - fills remaining space */}
			<View style={styles.albumPickerContainer}>
				<AlbumPicker
					albums={albums}
					recentAlbumUuids={recentAlbumUuids}
					selectedUuid={selectedAlbum}
					onSelect={setSelectedAlbum}
				/>
			</View>

			{/* Upload button */}
			<Pressable style={styles.uploadButton} onPress={handleUpload}>
				<Ionicons name="cloud-upload" size={20} color={colors.text} style={{ marginRight: spacing.sm }} />
				<Text style={styles.uploadButtonText}>Upload</Text>
			</Pressable>
		</SafeAreaView>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
		padding: spacing.md,
	},
	header: {
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "space-between",
		marginBottom: spacing.md,
	},
	cancelButton: {
		width: 40,
		height: 40,
		alignItems: "center",
		justifyContent: "center",
	},
	title: {
		fontSize: 18,
		fontWeight: "700",
		color: colors.text,
	},
	previewImage: {
		width: "100%",
		height: 200,
		borderRadius: borderRadius.md,
		marginBottom: spacing.sm,
	},
	previewPlaceholder: {
		width: "100%",
		height: 120,
		borderRadius: borderRadius.md,
		backgroundColor: colors.surface,
		alignItems: "center",
		justifyContent: "center",
		marginBottom: spacing.sm,
	},
	fileInfo: {
		marginBottom: spacing.md,
	},
	fileName: {
		fontSize: 15,
		fontWeight: "600",
		color: colors.text,
	},
	fileSize: {
		fontSize: 13,
		color: colors.textMuted,
		marginTop: 2,
	},
	albumPickerContainer: {
		flex: 1,
	},
	uploadButton: {
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "center",
		backgroundColor: colors.primary,
		paddingVertical: 14,
		borderRadius: borderRadius.md,
		marginTop: spacing.sm,
		marginBottom: spacing.lg,
	},
	uploadButtonText: {
		fontSize: 16,
		fontWeight: "700",
		color: colors.text,
	},
});
