import React, { useState } from "react";
import { View, Text, StyleSheet, Pressable, SafeAreaView, FlatList } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors, spacing, borderRadius } from "../theme";
import { AlbumPicker } from "./AlbumPicker";
import { FileListItem } from "./FileListItem";
import type { Album, FileInfo } from "../types";

interface Props {
	files: FileInfo[];
	albums: Album[];
	recentAlbumUuids: string[];
	onUpload: (files: FileInfo[], albumUuid: string | null, albumName: string | null) => void;
	onCancel: () => void;
}

export function UploadSheet({ files: initialFiles, albums, recentAlbumUuids, onUpload, onCancel }: Props) {
	const [files, setFiles] = useState<FileInfo[]>(initialFiles);
	const [selectedAlbum, setSelectedAlbum] = useState<string | null>(null);

	const handleRemoveFile = (index: number) => {
		setFiles((prev) => prev.filter((_, i) => i !== index));
	};

	const handleUpload = () => {
		const album = albums.find((a) => a.uuid === selectedAlbum);
		onUpload(files, selectedAlbum, album?.name ?? null);
	};

	const uploadLabel = files.length === 1 ? "Upload file" : `Upload ${files.length} files`;
	const isEmpty = files.length === 0;

	return (
		<SafeAreaView style={styles.container}>
			{/* Header */}
			<View style={styles.header}>
				<Pressable onPress={onCancel} style={styles.cancelButton}>
					<Ionicons name="close" size={24} color={colors.textMuted} />
				</Pressable>
				<Text style={styles.title}>Upload {files.length === 1 ? "File" : "Files"}</Text>
				<View style={{ width: 40 }} />
			</View>

			{/* File list */}
			<View style={styles.fileListContainer}>
				<FlatList
					data={files}
					keyExtractor={(_, index) => index.toString()}
					renderItem={({ item, index }) => (
						<FileListItem file={item} onRemove={() => handleRemoveFile(index)} />
					)}
					ListEmptyComponent={
						<View style={styles.emptyContainer}>
							<Text style={styles.emptyText}>All files removed</Text>
						</View>
					}
				/>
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
			<Pressable
				style={[styles.uploadButton, isEmpty && styles.uploadButtonDisabled]}
				onPress={handleUpload}
				disabled={isEmpty}
			>
				<Ionicons name="cloud-upload" size={20} color={colors.text} style={{ marginRight: spacing.sm }} />
				<Text style={styles.uploadButtonText}>{uploadLabel}</Text>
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
	fileListContainer: {
		maxHeight: 220,
		marginBottom: spacing.sm,
	},
	emptyContainer: {
		alignItems: "center",
		paddingVertical: spacing.lg,
	},
	emptyText: {
		color: colors.textMuted,
		fontSize: 14,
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
	uploadButtonDisabled: {
		opacity: 0.4,
	},
	uploadButtonText: {
		fontSize: 16,
		fontWeight: "700",
		color: colors.text,
	},
});
