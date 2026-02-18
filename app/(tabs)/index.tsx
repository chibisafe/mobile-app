import { useState, useCallback } from "react";
import { View, Text, StyleSheet, FlatList, RefreshControl } from "react-native";
import { useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { colors, spacing } from "../../src/theme";
import { initStorage, getUploadHistory } from "../../src/store/storage";
import { FileCard } from "../../src/components/FileCard";
import type { UploadHistoryItem } from "../../src/types";

export default function HistoryScreen() {
	const [history, setHistory] = useState<UploadHistoryItem[]>([]);
	const [refreshing, setRefreshing] = useState(false);

	const loadHistory = useCallback(async () => {
		await initStorage();
		setHistory(getUploadHistory());
	}, []);

	useFocusEffect(
		useCallback(() => {
			loadHistory();
		}, [loadHistory]),
	);

	const onRefresh = useCallback(() => {
		setRefreshing(true);
		loadHistory();
		setRefreshing(false);
	}, [loadHistory]);

	return (
		<View style={styles.container}>
			<FlatList
				data={history}
				keyExtractor={(item) => item.id}
				renderItem={({ item }) => <FileCard item={item} />}
				contentContainerStyle={styles.list}
				refreshControl={
					<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primaryLight} />
				}
				ListEmptyComponent={
					<View style={styles.empty}>
						<Ionicons name="cloud-upload-outline" size={64} color={colors.surfaceLight} />
						<Text style={styles.emptyTitle}>No uploads yet</Text>
						<Text style={styles.emptyText}>Share a file from any app to get started</Text>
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
