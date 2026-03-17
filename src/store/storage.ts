import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import type { Album, UploadHistoryItem, ServerConfig } from "../types";

// --- In-memory cache backed by AsyncStorage ---
// Reads are synchronous (from cache). Writes update cache + persist async.
// Call initStorage() on app start to hydrate the cache.

const cache = new Map<string, string>();
let initialized = false;

export async function initStorage(): Promise<void> {
	if (initialized) return;
	const keys = await AsyncStorage.getAllKeys();
	if (keys.length === 0) {
		initialized = true;
		return;
	}
	const entries = await AsyncStorage.multiGet(keys);
	for (const [key, value] of entries) {
		if (key != null && value != null) {
			cache.set(key, value);
		}
	}
	initialized = true;
}

function getItem(key: string): string | null {
	return cache.get(key) ?? null;
}

function setItem(key: string, value: string): void {
	cache.set(key, value);
	AsyncStorage.setItem(key, value);
}

function removeItem(key: string): void {
	cache.delete(key);
	AsyncStorage.removeItem(key);
}

function clearAll(): void {
	const keys = Array.from(cache.keys());
	cache.clear();
	AsyncStorage.multiRemove(keys);
}

// --- Keys ---

const KEYS = {
	ALBUMS: "albums",
	UPLOAD_HISTORY: "upload_history",
	SERVER_DOMAIN: "server_domain",
	SERVER_CONFIG: "server_config",
	RECENT_ALBUMS: "recent_albums",
} as const;

const SECURE_KEYS = {
	API_KEY: "chibisafe_api_key",
} as const;

// --- API Key (secure) ---

export async function getApiKey(): Promise<string | null> {
	return SecureStore.getItemAsync(SECURE_KEYS.API_KEY);
}

export async function setApiKey(key: string): Promise<void> {
	await SecureStore.setItemAsync(SECURE_KEYS.API_KEY, key);
}

export async function deleteApiKey(): Promise<void> {
	await SecureStore.deleteItemAsync(SECURE_KEYS.API_KEY);
}

// --- Server Domain ---

export function getDomain(): string | null {
	return getItem(KEYS.SERVER_DOMAIN);
}

export function setDomain(domain: string): void {
	setItem(KEYS.SERVER_DOMAIN, domain);
}

// --- Server Config ---

export function getServerConfig(): ServerConfig | null {
	const raw = getItem(KEYS.SERVER_CONFIG);
	if (!raw) return null;
	return JSON.parse(raw) as ServerConfig;
}

export function setServerConfig(config: ServerConfig): void {
	setItem(KEYS.SERVER_CONFIG, JSON.stringify(config));
}

// --- Albums ---

export function getAlbums(): Album[] {
	const raw = getItem(KEYS.ALBUMS);
	if (!raw) return [];
	return JSON.parse(raw) as Album[];
}

export function setAlbums(albums: Album[]): void {
	setItem(KEYS.ALBUMS, JSON.stringify(albums));
}

// --- Recent Albums ---

export function getRecentAlbums(): string[] {
	const raw = getItem(KEYS.RECENT_ALBUMS);
	if (!raw) return [];
	return JSON.parse(raw) as string[];
}

export function addRecentAlbum(uuid: string): void {
	const recent = getRecentAlbums().filter((id) => id !== uuid);
	recent.unshift(uuid);
	if (recent.length > 5) recent.length = 5;
	setItem(KEYS.RECENT_ALBUMS, JSON.stringify(recent));
}

// --- Upload History ---

export function getUploadHistory(): UploadHistoryItem[] {
	const raw = getItem(KEYS.UPLOAD_HISTORY);
	if (!raw) return [];
	return JSON.parse(raw) as UploadHistoryItem[];
}

export function addUploadHistoryItem(item: UploadHistoryItem): void {
	const history = getUploadHistory();
	history.unshift(item);
	if (history.length > 200) history.length = 200;
	setItem(KEYS.UPLOAD_HISTORY, JSON.stringify(history));
}

export function updateUploadHistoryItem(id: string, update: Partial<UploadHistoryItem>): void {
	const history = getUploadHistory();
	const index = history.findIndex((item) => item.id === id);
	if (index !== -1) {
		history[index] = { ...history[index], ...update };
		setItem(KEYS.UPLOAD_HISTORY, JSON.stringify(history));
	}
}

export function removeUploadHistoryItem(id: string): void {
	const history = getUploadHistory().filter((item) => item.id !== id);
	setItem(KEYS.UPLOAD_HISTORY, JSON.stringify(history));
}

export function clearUploadHistory(): void {
	removeItem(KEYS.UPLOAD_HISTORY);
}

// --- Reset ---

export async function resetAll(): Promise<void> {
	clearAll();
	await deleteApiKey();
}
