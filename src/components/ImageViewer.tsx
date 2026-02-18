import React from "react";
import { View, Text, StyleSheet, Pressable, Modal, Dimensions, Alert } from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import * as Linking from "expo-linking";
import { gestureHandlerRootHOC } from "react-native-gesture-handler";
import { Zoomable } from "@likashefqet/react-native-image-zoom";
import { useVideoPlayer, VideoView } from "expo-video";
import { colors, spacing, borderRadius } from "../theme";
import type { UploadedFile } from "../types";

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get("window");

interface Props {
	file: UploadedFile;
	visible: boolean;
	onClose: () => void;
}

function VideoContent({ file }: { file: UploadedFile }) {
	const player = useVideoPlayer(file.url, (p) => {
		p.loop = true;
		p.play();
	});

	return (
		<View style={styles.videoContainer}>
			<VideoView
				player={player}
				style={styles.video}
				allowsFullscreen
				allowsPictureInPicture
				contentFit="contain"
			/>
		</View>
	);
}

const ModalContent = gestureHandlerRootHOC(function ModalContentInner({ file, onClose }: Props) {
	const isVideo = file.type?.startsWith("video/");

	const handleCopyUrl = async () => {
		await Clipboard.setStringAsync(file.url);
		Alert.alert("Copied", "URL copied to clipboard");
	};

	const handleOpenBrowser = () => {
		Linking.openURL(file.url);
	};

	return (
		<View style={styles.overlay}>
			{/* Close button */}
			<Pressable style={styles.closeButton} onPress={onClose}>
				<Ionicons name="close" size={28} color={colors.text} />
			</Pressable>

			{/* File name */}
			<View style={styles.topBar}>
				<Text style={styles.fileName} numberOfLines={1}>
					{file.name}
				</Text>
			</View>

			{/* Content */}
			<View style={styles.contentContainer}>
				{isVideo ? (
					<VideoContent file={file} />
				) : (
					<Zoomable
						minScale={1}
						maxScale={8}
						doubleTapScale={3}
						isDoubleTapEnabled
						isPanEnabled
						isPinchEnabled
						style={styles.zoomable}
					>
						<Image source={{ uri: file.url }} style={styles.image} contentFit="contain" />
					</Zoomable>
				)}
			</View>

			{/* Action buttons */}
			<View style={styles.actions}>
				<Pressable style={styles.actionButton} onPress={handleCopyUrl}>
					<Ionicons name="copy-outline" size={22} color={colors.text} />
					<Text style={styles.actionText}>Copy URL</Text>
				</Pressable>
				<Pressable style={styles.actionButton} onPress={handleOpenBrowser}>
					<Ionicons name="open-outline" size={22} color={colors.text} />
					<Text style={styles.actionText}>Open</Text>
				</Pressable>
			</View>
		</View>
	);
});

export function ImageViewer({ file, visible, onClose }: Props) {
	return (
		<Modal visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={onClose}>
			<ModalContent file={file} visible={visible} onClose={onClose} />
		</Modal>
	);
}

const styles = StyleSheet.create({
	overlay: {
		flex: 1,
		backgroundColor: "rgba(0, 0, 0, 0.95)",
	},
	closeButton: {
		position: "absolute",
		top: 50,
		right: spacing.md,
		zIndex: 10,
		width: 44,
		height: 44,
		borderRadius: 22,
		backgroundColor: "rgba(255, 255, 255, 0.15)",
		alignItems: "center",
		justifyContent: "center",
	},
	topBar: {
		position: "absolute",
		top: 54,
		left: spacing.md,
		right: 60,
		zIndex: 10,
	},
	fileName: {
		fontSize: 15,
		fontWeight: "600",
		color: colors.text,
	},
	contentContainer: {
		flex: 1,
		marginTop: 90,
		marginBottom: spacing.sm,
	},
	zoomable: {
		flex: 1,
	},
	image: {
		width: SCREEN_W,
		height: SCREEN_H * 0.7,
	},
	videoContainer: {
		flex: 1,
		justifyContent: "center",
		alignItems: "center",
	},
	video: {
		width: SCREEN_W,
		height: SCREEN_H * 0.7,
	},
	actions: {
		flexDirection: "row",
		justifyContent: "center",
		paddingBottom: 50,
		paddingTop: spacing.md,
		gap: spacing.lg,
	},
	actionButton: {
		alignItems: "center",
		justifyContent: "center",
		backgroundColor: "rgba(255, 255, 255, 0.12)",
		paddingVertical: spacing.sm,
		paddingHorizontal: spacing.lg,
		borderRadius: borderRadius.md,
		minWidth: 120,
	},
	actionText: {
		fontSize: 13,
		color: colors.text,
		marginTop: spacing.xs,
		fontWeight: "500",
	},
});
