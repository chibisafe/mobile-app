import React, { useState, useMemo } from "react";
import { View, Text, StyleSheet, Pressable, ScrollView, TextInput } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors, spacing, borderRadius } from "../theme";
import type { Album } from "../types";

interface Props {
	albums: Album[];
	recentAlbumUuids: string[];
	selectedUuid: string | null;
	onSelect: (uuid: string | null) => void;
}

function AlbumItem({ album, selected, onPress }: { album: Album | null; selected: boolean; onPress: () => void }) {
	return (
		<Pressable style={[styles.item, selected && styles.itemSelected]} onPress={onPress}>
			<Ionicons
				name={selected ? "radio-button-on" : "radio-button-off"}
				size={20}
				color={selected ? colors.primaryLight : colors.textMuted}
			/>
			<Text style={styles.itemText}>{album ? album.name : "No album"}</Text>
			{album && <Text style={styles.itemCount}>{album.count}</Text>}
		</Pressable>
	);
}

export function AlbumPicker({ albums, recentAlbumUuids, selectedUuid, onSelect }: Props) {
	const [filter, setFilter] = useState("");

	const filterLower = filter.toLowerCase().trim();

	const recentAlbums = useMemo(
		() => recentAlbumUuids.map((uuid) => albums.find((a) => a.uuid === uuid)).filter((a): a is Album => a != null),
		[albums, recentAlbumUuids],
	);

	const recentUuidSet = new Set(recentAlbumUuids);

	const filteredRecent = useMemo(
		() => (filterLower ? recentAlbums.filter((a) => a.name.toLowerCase().includes(filterLower)) : recentAlbums),
		[recentAlbums, filterLower],
	);

	const filteredOther = useMemo(
		() =>
			albums
				.filter((a) => !recentUuidSet.has(a.uuid))
				.filter((a) => !filterLower || a.name.toLowerCase().includes(filterLower)),
		[albums, filterLower],
	);

	return (
		<View style={styles.container}>
			<Text style={styles.label}>Upload to album</Text>

			<View style={styles.searchContainer}>
				<Ionicons name="search" size={16} color={colors.textMuted} style={styles.searchIcon} />
				<TextInput
					style={styles.searchInput}
					placeholder="Filter albums..."
					placeholderTextColor={colors.textMuted}
					value={filter}
					onChangeText={setFilter}
					autoCapitalize="none"
					autoCorrect={false}
				/>
				{filter.length > 0 && (
					<Pressable onPress={() => setFilter("")} style={styles.clearButton}>
						<Ionicons name="close-circle" size={16} color={colors.textMuted} />
					</Pressable>
				)}
			</View>

			<ScrollView style={styles.list} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
				{!filterLower && (
					<AlbumItem album={null} selected={selectedUuid === null} onPress={() => onSelect(null)} />
				)}

				{filteredRecent.length > 0 && (
					<>
						<Text style={styles.sectionLabel}>Recent</Text>
						{filteredRecent.map((album) => (
							<AlbumItem
								key={album.uuid}
								album={album}
								selected={selectedUuid === album.uuid}
								onPress={() => onSelect(album.uuid)}
							/>
						))}
					</>
				)}

				{filteredOther.length > 0 && (
					<>
						{filteredRecent.length > 0 && <Text style={styles.sectionLabel}>All Albums</Text>}
						{filteredOther.map((album) => (
							<AlbumItem
								key={album.uuid}
								album={album}
								selected={selectedUuid === album.uuid}
								onPress={() => onSelect(album.uuid)}
							/>
						))}
					</>
				)}

				{filterLower && filteredRecent.length === 0 && filteredOther.length === 0 && (
					<Text style={styles.noResults}>No albums match "{filter}"</Text>
				)}
			</ScrollView>
		</View>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
	},
	label: {
		fontSize: 14,
		fontWeight: "600",
		color: colors.textMuted,
		marginBottom: spacing.sm,
	},
	searchContainer: {
		flexDirection: "row",
		alignItems: "center",
		backgroundColor: colors.surfaceLight,
		borderRadius: borderRadius.sm,
		paddingHorizontal: spacing.sm,
		marginBottom: spacing.sm,
		height: 38,
	},
	searchIcon: {
		marginRight: spacing.xs,
	},
	searchInput: {
		flex: 1,
		fontSize: 14,
		color: colors.text,
		paddingVertical: 0,
	},
	clearButton: {
		padding: spacing.xs,
	},
	sectionLabel: {
		fontSize: 12,
		fontWeight: "600",
		color: colors.textMuted,
		marginTop: spacing.sm,
		marginBottom: spacing.xs,
		paddingHorizontal: spacing.sm,
		textTransform: "uppercase",
		letterSpacing: 0.5,
	},
	list: {
		flex: 1,
	},
	item: {
		flexDirection: "row",
		alignItems: "center",
		paddingVertical: 12,
		paddingHorizontal: spacing.md,
		borderRadius: borderRadius.md,
		marginBottom: spacing.xs,
		backgroundColor: colors.surface,
		borderWidth: 1,
		borderColor: "transparent",
	},
	itemSelected: {
		backgroundColor: colors.surfaceLight,
		borderColor: colors.primaryLight,
	},
	itemText: {
		flex: 1,
		fontSize: 15,
		color: colors.text,
		marginLeft: spacing.sm,
	},
	itemCount: {
		fontSize: 12,
		color: colors.textMuted,
		backgroundColor: colors.surfaceLight,
		paddingHorizontal: spacing.sm,
		paddingVertical: 2,
		borderRadius: borderRadius.sm,
		overflow: "hidden",
	},
	noResults: {
		fontSize: 14,
		color: colors.textMuted,
		textAlign: "center",
		paddingVertical: spacing.lg,
	},
});
