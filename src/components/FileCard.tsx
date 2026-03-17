import React, { useRef } from "react";
import { View, Text, StyleSheet, Pressable, Alert, Animated } from "react-native";
import { Swipeable } from "react-native-gesture-handler";
import { Image } from "expo-image";
import * as Clipboard from "expo-clipboard";
import { Ionicons } from "@expo/vector-icons";
import { colors, spacing, borderRadius } from "../theme";
import type { UploadHistoryItem } from "../types";

interface Props {
	item: UploadHistoryItem;
	onRemove?: (id: string) => void;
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

function renderRightActions(_progress: Animated.AnimatedInterpolation<number>, dragX: Animated.AnimatedInterpolation<number>) {
	const translateX = dragX.interpolate({
		inputRange: [-80, 0],
		outputRange: [0, 80],
		extrapolate: "clamp",
	});

	return (
		<Animated.View style={[styles.deleteAction, { transform: [{ translateX }] }]}>
			<Ionicons name="trash" size={22} color={colors.text} />
		</Animated.View>
	);
}

export function FileCard({ item, onRemove }: Props) {
	const swipeableRef = useRef<Swipeable>(null);
	const isImage = item.fileType?.startsWith("image/");
	const thumbUri = item.thumb || (isImage ? item.url : undefined);
	const isUploading = item.status === "uploading";
	const progress = item.progress ?? 0;

	const handleCopy = async () => {
		if (item.url) {
			await Clipboard.setStringAsync(item.url);
			Alert.alert("Copied", "URL copied to clipboard");
		}
	};

	const handleSwipeOpen = () => {
		swipeableRef.current?.close();
		onRemove?.(item.id);
	};

	const card = (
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
				{isUploading ? (
					<Text style={styles.uploading}>Uploading...</Text>
				) : (
					<Text style={styles.meta}>
						{formatFileSize(item.fileSize)} &middot; {formatDate(item.uploadedAt)}
					</Text>
				)}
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
				{isUploading && (
					<View style={styles.progressTrack}>
						<View style={[styles.progressFill, { width: `${progress}%` }]} />
					</View>
				)}
			</View>
			<View style={styles.actions}>
				{isUploading && (
					<>
						<Ionicons name="cloud-upload" size={20} color={colors.accent} />
						<Text style={styles.progressText}>{progress}%</Text>
					</>
				)}
				{item.status === "completed" && <Ionicons name="copy-outline" size={20} color={colors.primaryLight} />}
				{item.status === "failed" && <Ionicons name="alert-circle" size={20} color={colors.error} />}
			</View>
		</Pressable>
	);

	// Don't allow swipe-to-delete on actively uploading items
	if (isUploading || !onRemove) {
		return card;
	}

	return (
		<Swipeable
			ref={swipeableRef}
			renderRightActions={renderRightActions}
			onSwipeableOpen={handleSwipeOpen}
			rightThreshold={60}
			overshootRight={false}
		>
			{card}
		</Swipeable>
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
	uploading: {
		fontSize: 12,
		color: colors.accent,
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
	progressTrack: {
		height: 4,
		borderRadius: 2,
		backgroundColor: colors.surfaceLight,
		marginTop: spacing.xs,
		overflow: "hidden",
	},
	progressFill: {
		height: "100%",
		borderRadius: 2,
		backgroundColor: colors.primaryLight,
	},
	actions: {
		padding: spacing.xs,
		alignItems: "center",
	},
	progressText: {
		fontSize: 10,
		color: colors.accent,
		marginTop: 2,
	},
	deleteAction: {
		backgroundColor: colors.error,
		justifyContent: "center",
		alignItems: "center",
		width: 80,
		borderRadius: borderRadius.md,
		marginBottom: spacing.sm,
		marginLeft: spacing.xs,
	},
});
