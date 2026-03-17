import React, { useState, useCallback, useMemo, useEffect, useRef } from "react";
import {
	View,
	Text,
	StyleSheet,
	FlatList,
	Pressable,
	RefreshControl,
	ActivityIndicator,
	Dimensions,
	Alert,
	TextInput,
	BackHandler,
	Platform,
} from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import { useFocusEffect, useRouter } from "expo-router";
import { colors, spacing, borderRadius } from "../../src/theme";
import { getAlbums as getCachedAlbums, setAlbums, getDomain, getApiKey } from "../../src/store/storage";
import { getAlbums, getAlbumFiles, getAllFiles } from "../../src/api/client";
import { ImageViewer } from "../../src/components/ImageViewer";
import { FloatingUploadButton } from "../../src/components/FloatingUploadButton";
import { setPendingUploadFiles } from "../../src/store/pendingUpload";
import type { Album, UploadedFile, FileInfo } from "../../src/types";

const SCREEN_WIDTH = Dimensions.get("window").width;
const GRID_GAP = spacing.xs;
const COLUMNS = 3;
const THUMB_SIZE = (SCREEN_WIDTH - spacing.md * 2 - GRID_GAP * (COLUMNS - 1)) / COLUMNS;
const FILES_PER_PAGE = 50;
const ALL_FILES_SENTINEL: Album = {
	uuid: "__all__",
	name: "All files",
	description: "",
	nsfw: false,
	count: 0,
	createdAt: "",
};

function FileTypeOverlay({ type }: { type?: string }) {
	if (type?.startsWith("video/")) {
		return (
			<View style={styles.typeOverlay}>
				<Ionicons name="play-circle" size={28} color="rgba(255,255,255,0.9)" />
			</View>
		);
	}
	if (type && !type.startsWith("image/")) {
		return (
			<View style={styles.typeOverlay}>
				<Ionicons name="document" size={20} color="rgba(255,255,255,0.9)" />
			</View>
		);
	}
	return null;
}

export default function GalleryScreen() {
	const [albums, setAlbumsState] = useState<Album[]>([]);
	const [albumFilter, setAlbumFilter] = useState("");
	const [selectedAlbum, setSelectedAlbum] = useState<Album | null>(null);
	const [files, setFiles] = useState<UploadedFile[]>([]);
	const [loading, setLoading] = useState(false);
	const [refreshing, setRefreshing] = useState(false);
	const [currentPage, setCurrentPage] = useState(1);
	const [totalFiles, setTotalFiles] = useState(0);
	const [jumpText, setJumpText] = useState("");
	const [viewerFile, setViewerFile] = useState<UploadedFile | null>(null);

	const albumListRef = useRef<FlatList>(null);
	const albumScrollOffset = useRef(0);
	const router = useRouter();

	const handleFilesSelected = useCallback(
		(selectedFiles: FileInfo[]) => {
			setPendingUploadFiles(selectedFiles);
			router.push("/upload?source=picker");
		},
		[router],
	);

	const totalPages = Math.max(1, Math.ceil(totalFiles / FILES_PER_PAGE));

	const goBackToAlbums = useCallback(() => {
		setSelectedAlbum(null);
		setFiles([]);
		setCurrentPage(1);
		setTotalFiles(0);
	}, []);

	// Intercept hardware back button when viewing album files
	useEffect(() => {
		if (Platform.OS !== "android" || !selectedAlbum) return;

		const handler = () => {
			goBackToAlbums();
			return true; // handled — prevent default navigation
		};

		const sub = BackHandler.addEventListener("hardwareBackPress", handler);
		return () => sub.remove();
	}, [selectedAlbum, goBackToAlbums]);

	// Restore album list scroll position after returning from album files
	useEffect(() => {
		if (!selectedAlbum && albumScrollOffset.current > 0) {
			const timer = setTimeout(() => {
				albumListRef.current?.scrollToOffset({
					offset: albumScrollOffset.current,
					animated: false,
				});
			}, 100);
			return () => clearTimeout(timer);
		}
	}, [selectedAlbum]);

	const filteredAlbums = useMemo(() => {
		const q = albumFilter.toLowerCase().trim();
		if (!q) return albums;
		return albums.filter((a) => a.name.toLowerCase().includes(q));
	}, [albums, albumFilter]);

	const loadAlbums = useCallback(async () => {
		setAlbumsState(getCachedAlbums());

		const domain = getDomain();
		const apiKey = await getApiKey();
		if (!domain || !apiKey) return;

		try {
			const fetched = await getAlbums(domain, apiKey);
			setAlbumsState(fetched);
			setAlbums(fetched);
		} catch {
			// Keep cached version
		}
	}, []);

	useFocusEffect(
		useCallback(() => {
			if (!selectedAlbum) loadAlbums();
		}, [selectedAlbum, loadAlbums]),
	);

	const loadFiles = async (album: Album, page: number = 1) => {
		setSelectedAlbum(album);
		setLoading(true);
		setCurrentPage(page);

		const domain = getDomain();
		const apiKey = await getApiKey();
		if (!domain || !apiKey) {
			setLoading(false);
			return;
		}

		try {
			const result =
				album.uuid === ALL_FILES_SENTINEL.uuid
					? await getAllFiles(domain, apiKey, page, FILES_PER_PAGE)
					: await getAlbumFiles(domain, apiKey, album.uuid, page);
			setFiles(result.files);
			setTotalFiles(result.total);
		} catch {
			Alert.alert("Error", "Failed to load files");
		} finally {
			setLoading(false);
		}
	};

	const goToPage = (page: number) => {
		if (!selectedAlbum || page < 1 || page > totalPages || page === currentPage) return;
		loadFiles(selectedAlbum, page);
	};

	const handleJump = () => {
		const page = parseInt(jumpText, 10);
		if (!isNaN(page) && page >= 1 && page <= totalPages) {
			goToPage(page);
			setJumpText("");
		}
	};

	const onRefresh = async () => {
		setRefreshing(true);
		if (selectedAlbum) {
			await loadFiles(selectedAlbum, currentPage);
		} else {
			await loadAlbums();
		}
		setRefreshing(false);
	};

	const handleFileTap = async (file: UploadedFile) => {
		if (file.type?.startsWith("image/") || file.type?.startsWith("video/") || file.thumb) {
			setViewerFile(file);
		} else {
			await Clipboard.setStringAsync(file.url);
			Alert.alert("Copied", "URL copied to clipboard");
		}
	};

	if (selectedAlbum) {
		return (
			<View style={styles.container}>
				<Pressable style={styles.backButton} onPress={goBackToAlbums}>
					<Ionicons name="arrow-back" size={20} color={colors.primaryLight} />
					<Text style={styles.backText}>Albums</Text>
				</Pressable>
				<Text style={styles.albumTitle}>{selectedAlbum.name}</Text>

				{loading ? (
					<View style={styles.center}>
						<ActivityIndicator color={colors.primaryLight} size="large" />
					</View>
				) : (
					<>
						<FlatList
							data={files}
							keyExtractor={(item) => item.uuid}
							numColumns={COLUMNS}
							columnWrapperStyle={styles.gridRow}
							contentContainerStyle={styles.gridContent}
							refreshControl={
								<RefreshControl
									refreshing={refreshing}
									onRefresh={onRefresh}
									tintColor={colors.primaryLight}
								/>
							}
							renderItem={({ item }) => (
								<Pressable onPress={() => handleFileTap(item)}>
									<View style={styles.gridItem}>
										{item.thumb ||
										item.type?.startsWith("image/") ||
										item.type?.startsWith("video/") ? (
											<View>
												<Image
													source={{ uri: item.thumb || item.url }}
													style={styles.gridImage}
													contentFit="cover"
												/>
												<FileTypeOverlay type={item.type} />
											</View>
										) : (
											<View style={[styles.gridImage, styles.filePlaceholder]}>
												<Ionicons name="document" size={24} color={colors.textMuted} />
											</View>
										)}
									</View>
								</Pressable>
							)}
							ListEmptyComponent={
								<View style={styles.center}>
									<Text style={styles.emptyText}>No files in this album</Text>
								</View>
							}
						/>

						{totalPages > 1 && (
							<View style={styles.pagination}>
								<Pressable
									style={[styles.pageButton, currentPage === 1 && styles.pageButtonDisabled]}
									onPress={() => goToPage(currentPage - 1)}
									disabled={currentPage === 1}
								>
									<Ionicons
										name="chevron-back"
										size={18}
										color={currentPage === 1 ? colors.surfaceLight : colors.text}
									/>
								</Pressable>

								<Text style={styles.pageInfo}>
									{currentPage} / {totalPages}
								</Text>

								<Pressable
									style={[styles.pageButton, currentPage === totalPages && styles.pageButtonDisabled]}
									onPress={() => goToPage(currentPage + 1)}
									disabled={currentPage === totalPages}
								>
									<Ionicons
										name="chevron-forward"
										size={18}
										color={currentPage === totalPages ? colors.surfaceLight : colors.text}
									/>
								</Pressable>

								<View style={styles.jumpContainer}>
									<TextInput
										style={styles.jumpInput}
										placeholder="#"
										placeholderTextColor={colors.textMuted}
										value={jumpText}
										onChangeText={setJumpText}
										onSubmitEditing={handleJump}
										keyboardType="number-pad"
										returnKeyType="go"
									/>
									<Pressable style={styles.jumpButton} onPress={handleJump}>
										<Text style={styles.jumpButtonText}>Go</Text>
									</Pressable>
								</View>
							</View>
						)}
					</>
				)}

				<FloatingUploadButton onFilesSelected={handleFilesSelected} />

				{viewerFile && (
					<ImageViewer file={viewerFile} visible={!!viewerFile} onClose={() => setViewerFile(null)} />
				)}
			</View>
		);
	}

	return (
		<View style={styles.container}>
			<View style={styles.searchContainer}>
				<Ionicons name="search" size={16} color={colors.textMuted} style={styles.searchIcon} />
				<TextInput
					style={styles.searchInput}
					placeholder="Filter albums..."
					placeholderTextColor={colors.textMuted}
					value={albumFilter}
					onChangeText={setAlbumFilter}
					autoCapitalize="none"
					autoCorrect={false}
				/>
				{albumFilter.length > 0 && (
					<Pressable onPress={() => setAlbumFilter("")} style={styles.clearButton}>
						<Ionicons name="close-circle" size={16} color={colors.textMuted} />
					</Pressable>
				)}
			</View>
			<FlatList
				ref={albumListRef}
				data={filteredAlbums}
				keyExtractor={(item) => item.uuid}
				contentContainerStyle={styles.list}
				keyboardShouldPersistTaps="handled"
				onScroll={(e) => {
					albumScrollOffset.current = e.nativeEvent.contentOffset.y;
				}}
				scrollEventThrottle={16}
				refreshControl={
					<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primaryLight} />
				}
				ListHeaderComponent={
					!albumFilter ? (
						<Pressable style={styles.albumCard} onPress={() => loadFiles(ALL_FILES_SENTINEL)}>
							<View style={styles.albumIcon}>
								<Ionicons name="grid" size={28} color={colors.accent} />
							</View>
							<View style={styles.albumInfo}>
								<Text style={styles.albumName}>All files</Text>
								<Text style={styles.albumCount}>Browse all uploads</Text>
							</View>
							<Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
						</Pressable>
					) : null
				}
				renderItem={({ item }) => (
					<Pressable style={styles.albumCard} onPress={() => loadFiles(item)}>
						<View style={styles.albumIcon}>
							<Ionicons name="folder" size={28} color={colors.primaryLight} />
						</View>
						<View style={styles.albumInfo}>
							<Text style={styles.albumName}>{item.name}</Text>
							<Text style={styles.albumCount}>
								{item.count} {item.count === 1 ? "file" : "files"}
							</Text>
						</View>
						<Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
					</Pressable>
				)}
				ListEmptyComponent={
					<View style={styles.center}>
						{albumFilter ? (
							<Text style={styles.emptyText}>No albums match "{albumFilter}"</Text>
						) : (
							<>
								<Ionicons name="folder-open-outline" size={64} color={colors.surfaceLight} />
								<Text style={styles.emptyTitle}>No albums</Text>
								<Text style={styles.emptyText}>Connect to a server in Settings first</Text>
							</>
						)}
					</View>
				}
			/>
			<FloatingUploadButton onFilesSelected={handleFilesSelected} />
		</View>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
		backgroundColor: colors.background,
	},
	searchContainer: {
		flexDirection: "row",
		alignItems: "center",
		backgroundColor: colors.surfaceLight,
		borderRadius: borderRadius.sm,
		paddingHorizontal: spacing.sm,
		marginHorizontal: spacing.md,
		marginTop: spacing.sm,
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
	list: {
		padding: spacing.md,
		flexGrow: 1,
	},
	albumCard: {
		flexDirection: "row",
		alignItems: "center",
		backgroundColor: colors.surface,
		borderRadius: borderRadius.md,
		padding: spacing.md,
		marginBottom: spacing.sm,
		borderWidth: 1,
		borderColor: colors.border,
	},
	albumIcon: {
		width: 44,
		height: 44,
		borderRadius: borderRadius.sm,
		backgroundColor: colors.surfaceLight,
		alignItems: "center",
		justifyContent: "center",
		marginRight: spacing.sm,
	},
	albumInfo: {
		flex: 1,
	},
	albumName: {
		fontSize: 16,
		fontWeight: "600",
		color: colors.text,
	},
	albumCount: {
		fontSize: 13,
		color: colors.textMuted,
		marginTop: 2,
	},
	backButton: {
		flexDirection: "row",
		alignItems: "center",
		paddingHorizontal: spacing.md,
		paddingTop: spacing.sm,
	},
	backText: {
		fontSize: 15,
		color: colors.primaryLight,
		marginLeft: spacing.xs,
	},
	albumTitle: {
		fontSize: 20,
		fontWeight: "700",
		color: colors.text,
		paddingHorizontal: spacing.md,
		paddingVertical: spacing.sm,
	},
	gridContent: {
		padding: spacing.md,
	},
	gridRow: {
		gap: GRID_GAP,
		marginBottom: GRID_GAP,
	},
	gridItem: {
		width: THUMB_SIZE,
	},
	gridImage: {
		width: THUMB_SIZE,
		height: THUMB_SIZE,
		borderRadius: borderRadius.sm,
	},
	filePlaceholder: {
		backgroundColor: colors.surfaceLight,
		alignItems: "center",
		justifyContent: "center",
	},
	typeOverlay: {
		position: "absolute",
		bottom: 4,
		right: 4,
		backgroundColor: "rgba(0,0,0,0.5)",
		borderRadius: 12,
		padding: 2,
	},
	center: {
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
	pagination: {
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "center",
		paddingVertical: spacing.sm,
		paddingHorizontal: spacing.md,
		borderTopWidth: 1,
		borderTopColor: colors.border,
		backgroundColor: colors.surface,
	},
	pageButton: {
		width: 36,
		height: 36,
		borderRadius: borderRadius.sm,
		backgroundColor: colors.surfaceLight,
		alignItems: "center",
		justifyContent: "center",
	},
	pageButtonDisabled: {
		opacity: 0.3,
	},
	pageInfo: {
		fontSize: 14,
		fontWeight: "600",
		color: colors.text,
		marginHorizontal: spacing.md,
		minWidth: 60,
		textAlign: "center",
	},
	jumpContainer: {
		flexDirection: "row",
		alignItems: "center",
		marginLeft: spacing.md,
	},
	jumpInput: {
		width: 44,
		height: 36,
		borderRadius: borderRadius.sm,
		backgroundColor: colors.surfaceLight,
		color: colors.text,
		fontSize: 14,
		textAlign: "center",
		paddingVertical: 0,
	},
	jumpButton: {
		height: 36,
		paddingHorizontal: spacing.sm,
		borderRadius: borderRadius.sm,
		backgroundColor: colors.primary,
		alignItems: "center",
		justifyContent: "center",
		marginLeft: spacing.xs,
	},
	jumpButtonText: {
		fontSize: 13,
		fontWeight: "600",
		color: colors.text,
	},
});
