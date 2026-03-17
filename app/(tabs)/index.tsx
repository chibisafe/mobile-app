import { useState, useCallback, useEffect, useRef } from "react";
import { View, Text, StyleSheet, FlatList, RefreshControl } from "react-native";
import { useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { colors, spacing } from "../../src/theme";
import { initStorage, getUploadHistory, removeUploadHistoryItem } from "../../src/store/storage";
import { FileCard } from "../../src/components/FileCard";
import type { UploadHistoryItem } from "../../src/types";

const POLL_INTERVAL_MS = 1000;

export default function HistoryScreen() {
	const [history, setHistory] = useState<UploadHistoryItem[]>([]);
	const [refreshing, setRefreshing] = useState(false);
	const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
	const isFocused = useRef(false);

	const loadHistory = useCallback(async () => {
		await initStorage();
		setHistory(getUploadHistory());
	}, []);

	// Start/stop polling based on focus and active uploads
	const startPolling = useCallback(() => {
		if (pollRef.current) return;
		pollRef.current = setInterval(() => {
			const current = getUploadHistory();
			setHistory(current);
			// Stop polling when no active uploads and screen is focused
			if (!current.some((item) => item.status === "uploading") && pollRef.current) {
				clearInterval(pollRef.current);
				pollRef.current = null;
			}
		}, POLL_INTERVAL_MS);
	}, []);

	useFocusEffect(
		useCallback(() => {
			isFocused.current = true;
			loadHistory().then(() => {
				// Always start polling on focus — catches newly pre-created items
				startPolling();
			});

			return () => {
				isFocused.current = false;
				if (pollRef.current) {
					clearInterval(pollRef.current);
					pollRef.current = null;
				}
			};
		}, [loadHistory, startPolling]),
	);

	const handleRemove = useCallback((id: string) => {
		removeUploadHistoryItem(id);
		setHistory(getUploadHistory());
	}, []);

	const onRefresh = useCallback(() => {
		setRefreshing(true);
		loadHistory().then(() => setRefreshing(false));
	}, [loadHistory]);

	return (
		<View style={styles.container}>
			<FlatList
				data={history}
				keyExtractor={(item) => item.id}
				renderItem={({ item }) => <FileCard item={item} onRemove={handleRemove} />}
				contentContainerStyle={styles.list}
				refreshControl={
					<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primaryLight} />
				}
				ListEmptyComponent={
					<View style={styles.empty}>
						<Ionicons name="cloud-upload-outline" size={64} color={colors.surfaceLight} />
						<Text style={styles.emptyTitle}>No uploads yet</Text>
						<Text style={styles.emptyText}>Share a file from any app or use the upload button in Gallery</Text>
					</View>
				}
			/>
		</View>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
		backgroundColor: colors.background,
	},
	list: {
		padding: spacing.md,
		flexGrow: 1,
	},
	empty: {
		flex: 1,
		alignItems: "center",
		justifyContent: "center",
		paddingTop: 120,
	},
	emptyTitle: {
		fontSize: 18,
		fontWeight: "600",
		color: colors.text,
		marginTop: spacing.md,
	},
	emptyText: {
		fontSize: 14,
		color: colors.textMuted,
		marginTop: spacing.xs,
		textAlign: "center",
	},
});
