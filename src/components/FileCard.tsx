import React from "react";
import { View, Text, StyleSheet, Pressable, Alert } from "react-native";
import { Image } from "expo-image";
import * as Clipboard from "expo-clipboard";
import { Ionicons } from "@expo/vector-icons";
import { colors, spacing, borderRadius } from "../theme";
import type { UploadHistoryItem } from "../types";

interface Props {
	item: UploadHistoryItem;
}

function formatFileSize(bytes: number): string {
	if (bytes < 1024) return `${bytes} B`;
	if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
	return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(iso: string): string {
	const d = new Date(iso);
	return d.toLocaleDateString(undefined, {
		month: "short",
		day: "numeric",
		hour: "2-digit",
		minute: "2-digit",
	});
}

export function FileCard({ item }: Props) {
	const isImage = item.fileType?.startsWith("image/");
	const thumbUri = item.thumb || (isImage ? item.url : undefined);

	const handleCopy = async () => {
		if (item.url) {
			await Clipboard.setStringAsync(item.url);
			Alert.alert("Copied", "URL copied to clipboard");
		}
	};

	return (
		<Pressable style={styles.container} onPress={handleCopy}>
			<View style={styles.thumbContainer}>
				{thumbUri ? (
					<Image source={{ uri: thumbUri }} style={styles.thumb} contentFit="cover" />
				) : (
					<View style={styles.thumbPlaceholder}>
						<Ionicons name="document" size={24} color={colors.textMuted} />
					</View>
				)}
			</View>
			<View style={styles.info}>
				<Text style={styles.fileName} numberOfLines={1}>
					{item.fileName}
				</Text>
				<Text style={styles.meta}>
					{formatFileSize(item.fileSize)} &middot; {formatDate(item.uploadedAt)}
				</Text>
				{item.albumName && (
					<Text style={styles.album} numberOfLines={1}>
						{item.albumName}
					</Text>
				)}
				{item.status === "failed" && (
					<Text style={styles.error} numberOfLines={1}>
						{item.error ?? "Upload failed"}
					</Text>
				)}
			</View>
			<View style={styles.actions}>
				{item.status === "uploading" && <Ionicons name="cloud-upload" size={20} color={colors.accent} />}
				{item.status === "completed" && <Ionicons name="copy-outline" size={20} color={colors.primaryLight} />}
				{item.status === "failed" && <Ionicons name="alert-circle" size={20} color={colors.error} />}
			</View>
		</Pressable>
	);
}

const styles = StyleSheet.create({
	container: {
		flexDirection: "row",
		alignItems: "center",
		backgroundColor: colors.surface,
		borderRadius: borderRadius.md,
		padding: spacing.sm,
		marginBottom: spacing.sm,
		borderWidth: 1,
		borderColor: colors.border,
	},
	thumbContainer: {
		width: 52,
		height: 52,
		borderRadius: borderRadius.sm,
		overflow: "hidden",
		marginRight: spacing.sm,
	},
	thumb: {
		width: "100%",
		height: "100%",
	},
	thumbPlaceholder: {
		width: "100%",
		height: "100%",
		backgroundColor: colors.surfaceLight,
		alignItems: "center",
		justifyContent: "center",
	},
	info: {
		flex: 1,
		marginRight: spacing.sm,
	},
	fileName: {
		fontSize: 14,
		fontWeight: "600",
		color: colors.text,
	},
	meta: {
		fontSize: 12,
		color: colors.textMuted,
		marginTop: 2,
	},
	album: {
		fontSize: 11,
		color: colors.primaryLight,
		marginTop: 2,
	},
	error: {
		fontSize: 11,
		color: colors.error,
		marginTop: 2,
	},
	actions: {
		padding: spacing.xs,
	},
});
