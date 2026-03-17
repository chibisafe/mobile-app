import React from "react";
import { StyleSheet, Pressable, Text, Alert, Platform, ActionSheetIOS } from "react-native";
import * as ImagePicker from "expo-image-picker";
import * as DocumentPicker from "expo-document-picker";
import { Ionicons } from "@expo/vector-icons";
import { colors, spacing, borderRadius } from "../theme";
import { getServerConfig } from "../store/storage";
import type { FileInfo } from "../types";

interface Props {
	onFilesSelected: (files: FileInfo[]) => void;
}

function normalizeImagePickerResults(assets: ImagePicker.ImagePickerAsset[]): FileInfo[] {
	return assets.map((asset) => ({
		uri: asset.uri,
		fileName: asset.fileName ?? `photo_${Date.now()}`,
		fileSize: asset.fileSize ?? 0,
		mimeType: asset.mimeType ?? "application/octet-stream",
	}));
}

function normalizeDocumentPickerResults(assets: DocumentPicker.DocumentPickerAsset[]): FileInfo[] {
	return assets.map((asset) => ({
		uri: asset.uri,
		fileName: asset.name,
		fileSize: asset.size ?? 0,
		mimeType: asset.mimeType ?? "application/octet-stream",
	}));
}

function validateFiles(files: FileInfo[]): FileInfo[] {
	const config = getServerConfig();
	if (!config) return files;

	const maxSize = config.maxSize ?? Number.MAX_SAFE_INTEGER;
	const blocked = config.blockedExtensions ?? [];

	const valid: FileInfo[] = [];

	for (const file of files) {
		const ext = file.fileName.split(".").pop()?.toLowerCase() ?? "";

		if (file.fileSize > maxSize) {
			const maxMB = Math.round(maxSize / (1024 * 1024));
			Alert.alert("File too large", `"${file.fileName}" exceeds the ${maxMB}MB limit and was removed.`);
			continue;
		}

		if (blocked.includes(ext)) {
			Alert.alert("Blocked extension", `"${file.fileName}" has a blocked file extension (.${ext}) and was removed.`);
			continue;
		}

		valid.push(file);
	}

	return valid;
}

async function pickMedia(): Promise<FileInfo[]> {
	const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
	if (!permission.granted) {
		Alert.alert(
			"Permission required",
			"Please allow access to your photo library in Settings.",
			[{ text: "OK" }],
		);
		return [];
	}

	const result = await ImagePicker.launchImageLibraryAsync({
		allowsMultipleSelection: true,
		mediaTypes: ["images", "videos"],
		quality: 1,
	});

	if (result.canceled) return [];
	return normalizeImagePickerResults(result.assets);
}

async function pickDocuments(): Promise<FileInfo[]> {
	const result = await DocumentPicker.getDocumentAsync({
		type: "*/*",
		multiple: true,
		copyToCacheDirectory: true,
	});

	if (result.canceled) return [];
	return normalizeDocumentPickerResults(result.assets);
}

export function FloatingUploadButton({ onFilesSelected }: Props) {
	const showPicker = () => {
		const options = ["Photos & Videos", "Files", "Cancel"];
		const cancelButtonIndex = 2;

		const handleSelection = async (index: number) => {
			let files: FileInfo[] = [];

			if (index === 0) {
				files = await pickMedia();
			} else if (index === 1) {
				files = await pickDocuments();
			} else {
				return;
			}

			if (files.length === 0) return;

			const validated = validateFiles(files);
			if (validated.length === 0) {
				Alert.alert("No valid files", "All selected files were rejected by server restrictions.");
				return;
			}

			onFilesSelected(validated);
		};

		if (Platform.OS === "ios") {
			ActionSheetIOS.showActionSheetWithOptions(
				{ options, cancelButtonIndex },
				(buttonIndex) => handleSelection(buttonIndex),
			);
		} else {
			Alert.alert("Upload", "Choose file source", [
				{ text: "Photos & Videos", onPress: () => handleSelection(0) },
				{ text: "Files", onPress: () => handleSelection(1) },
				{ text: "Cancel", style: "cancel" },
			]);
		}
	};

	return (
		<Pressable style={styles.fab} onPress={showPicker}>
			<Ionicons name="add" size={22} color={colors.text} />
			<Text style={styles.fabLabel}>Upload</Text>
		</Pressable>
	);
}

const styles = StyleSheet.create({
	fab: {
		position: "absolute",
		bottom: spacing.md,
		right: spacing.md,
		flexDirection: "row",
		alignItems: "center",
		backgroundColor: colors.primary,
		paddingVertical: 12,
		paddingHorizontal: 18,
		borderRadius: borderRadius.xl,
		elevation: 6,
		shadowColor: "#000",
		shadowOffset: { width: 0, height: 4 },
		shadowOpacity: 0.3,
		shadowRadius: 6,
		gap: spacing.xs,
	},
	fabLabel: {
		fontSize: 15,
		fontWeight: "700",
		color: colors.text,
	},
});
