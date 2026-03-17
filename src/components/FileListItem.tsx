import React from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { colors, spacing, borderRadius } from "../theme";
import type { FileInfo } from "../types";

interface Props {
	file: FileInfo;
	onRemove: () => void;
}

function formatFileSize(bytes: number): string {
	if (bytes < 1024) return `${bytes} B`;
	if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
	if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
	return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
}

function getMimeIcon(mimeType: string): keyof typeof Ionicons.glyphMap {
	if (mimeType.startsWith("image/")) return "image";
	if (mimeType.startsWith("video/")) return "videocam";
	if (mimeType.startsWith("audio/")) return "musical-note";
	if (mimeType.includes("pdf")) return "document-text";
	return "document";
}

export function FileListItem({ file, onRemove }: Props) {
	const isMedia = file.mimeType.startsWith("image/") || file.mimeType.startsWith("video/");

	return (
		<View style={styles.container}>
			{isMedia ? (
				<Image source={{ uri: file.uri }} style={styles.thumbnail} contentFit="cover" />
			) : (
				<View style={[styles.thumbnail, styles.iconPlaceholder]}>
					<Ionicons name={getMimeIcon(file.mimeType)} size={22} color={colors.textMuted} />
				</View>
			)}
			<View style={styles.info}>
				<Text style={styles.fileName} numberOfLines={1}>
					{file.fileName}
				</Text>
				<Text style={styles.fileSize}>{formatFileSize(file.fileSize)}</Text>
			</View>
			<Pressable onPress={onRemove} style={styles.removeButton} hitSlop={8}>
				<Ionicons name="close-circle" size={22} color={colors.textMuted} />
			</Pressable>
		</View>
	);
}

const styles = StyleSheet.create({
	container: {
		flexDirection: "row",
		alignItems: "center",
		backgroundColor: colors.surface,
		borderRadius: borderRadius.sm,
		padding: spacing.sm,
		marginBottom: spacing.xs,
		borderWidth: 1,
		borderColor: colors.border,
	},
	thumbnail: {
		width: 44,
		height: 44,
		borderRadius: borderRadius.sm,
	},
	iconPlaceholder: {
		backgroundColor: colors.surfaceLight,
		alignItems: "center",
		justifyContent: "center",
	},
	info: {
		flex: 1,
		marginLeft: spacing.sm,
	},
	fileName: {
		fontSize: 14,
		fontWeight: "600",
		color: colors.text,
	},
	fileSize: {
		fontSize: 12,
		color: colors.textMuted,
		marginTop: 2,
	},
	removeButton: {
		padding: spacing.xs,
	},
});
