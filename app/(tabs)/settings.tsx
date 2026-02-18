import React, { useState, useEffect } from "react";
import {
	View,
	Text,
	StyleSheet,
	TextInput,
	Pressable,
	ScrollView,
	ActivityIndicator,
	Alert,
	KeyboardAvoidingView,
	Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors, spacing, borderRadius } from "../../src/theme";
import {
	getDomain,
	setDomain as saveDomain,
	getApiKey,
	setApiKey as saveApiKey,
	setServerConfig,
	setAlbums,
	resetAll,
} from "../../src/store/storage";
import { testConnection, getAlbums } from "../../src/api/client";
import { ConnectionStatus } from "../../src/components/ConnectionStatus";

export default function SettingsScreen() {
	const [domain, setDomain] = useState("");
	const [apiKey, setApiKey] = useState("");
	const [connectionStatus, setConnectionStatus] = useState<"connected" | "disconnected" | "checking">("disconnected");
	const [testing, setTesting] = useState(false);
	const [savedDomain, setSavedDomain] = useState<string | undefined>();

	useEffect(() => {
		(async () => {
			const storedDomain = getDomain();
			const storedKey = await getApiKey();
			if (storedDomain) {
				setDomain(storedDomain);
				setSavedDomain(storedDomain);
			}
			if (storedKey) {
				setApiKey(storedKey);
			}
			if (storedDomain && storedKey) {
				setConnectionStatus("connected");
			}
		})();
	}, []);

	const handleTestConnection = async () => {
		if (!domain.trim()) {
			Alert.alert("Error", "Please enter a server domain");
			return;
		}
		if (!apiKey.trim()) {
			Alert.alert("Error", "Please enter an API key");
			return;
		}

		setTesting(true);
		setConnectionStatus("checking");

		const result = await testConnection(domain.trim(), apiKey.trim());

		if (result.ok && result.config) {
			saveDomain(result.config.domain);
			await saveApiKey(apiKey.trim());
			setServerConfig(result.config);
			setSavedDomain(result.config.domain);
			setConnectionStatus("connected");

			// Fetch and cache albums
			try {
				const albums = await getAlbums(result.config.domain, apiKey.trim());
				setAlbums(albums);
			} catch {
				// Non-critical
			}

			Alert.alert("Connected", "Successfully connected to Chibisafe server");
		} else {
			setConnectionStatus("disconnected");
			Alert.alert("Connection Failed", result.error ?? "Unknown error");
		}

		setTesting(false);
	};

	const handleReset = () => {
		Alert.alert("Reset", "Clear all stored data? You will need to reconfigure the server.", [
			{ text: "Cancel", style: "cancel" },
			{
				text: "Reset",
				style: "destructive",
				onPress: async () => {
					await resetAll();
					setDomain("");
					setApiKey("");
					setSavedDomain(undefined);
					setConnectionStatus("disconnected");
				},
			},
		]);
	};

	return (
		<KeyboardAvoidingView style={styles.container} behavior={Platform.OS === "ios" ? "padding" : "height"}>
			<ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
				<ConnectionStatus status={connectionStatus} domain={savedDomain} />

				<View style={styles.section}>
					<Text style={styles.sectionTitle}>Server</Text>

					<Text style={styles.label}>Domain</Text>
					<TextInput
						style={styles.input}
						value={domain}
						onChangeText={setDomain}
						placeholder="https://chibisafe.example.com"
						placeholderTextColor={colors.textMuted}
						autoCapitalize="none"
						autoCorrect={false}
						keyboardType="url"
					/>

					<Text style={styles.label}>API Key</Text>
					<TextInput
						style={styles.input}
						value={apiKey}
						onChangeText={setApiKey}
						placeholder="Your API key"
						placeholderTextColor={colors.textMuted}
						autoCapitalize="none"
						autoCorrect={false}
						secureTextEntry
					/>

					<Pressable
						style={[styles.button, testing && styles.buttonDisabled]}
						onPress={handleTestConnection}
						disabled={testing}
					>
						{testing ? (
							<ActivityIndicator color={colors.text} />
						) : (
							<>
								<Ionicons
									name="flash"
									size={18}
									color={colors.text}
									style={{ marginRight: spacing.sm }}
								/>
								<Text style={styles.buttonText}>Test Connection</Text>
							</>
						)}
					</Pressable>
				</View>

				<View style={styles.section}>
					<Text style={styles.sectionTitle}>Data</Text>
					<Pressable style={styles.dangerButton} onPress={handleReset}>
						<Ionicons name="trash" size={18} color={colors.error} style={{ marginRight: spacing.sm }} />
						<Text style={styles.dangerButtonText}>Reset All Data</Text>
					</Pressable>
				</View>

				<Text style={styles.version}>Chibisafe Uploader v1.0.0</Text>
			</ScrollView>
		</KeyboardAvoidingView>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
		backgroundColor: colors.background,
	},
	content: {
		padding: spacing.md,
		paddingBottom: spacing.xxl,
	},
	section: {
		marginTop: spacing.lg,
	},
	sectionTitle: {
		fontSize: 13,
		fontWeight: "700",
		color: colors.textMuted,
		textTransform: "uppercase",
		letterSpacing: 0.5,
		marginBottom: spacing.sm,
	},
	label: {
		fontSize: 14,
		fontWeight: "500",
		color: colors.text,
		marginBottom: spacing.xs,
		marginTop: spacing.sm,
	},
	input: {
		backgroundColor: colors.surface,
		borderRadius: borderRadius.md,
		borderWidth: 1,
		borderColor: colors.border,
		padding: spacing.md,
		fontSize: 15,
		color: colors.text,
	},
	button: {
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "center",
		backgroundColor: colors.primary,
		paddingVertical: 14,
		borderRadius: borderRadius.md,
		marginTop: spacing.md,
	},
	buttonDisabled: {
		opacity: 0.6,
	},
	buttonText: {
		fontSize: 16,
		fontWeight: "600",
		color: colors.text,
	},
	dangerButton: {
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "center",
		backgroundColor: colors.surface,
		paddingVertical: 14,
		borderRadius: borderRadius.md,
		borderWidth: 1,
		borderColor: colors.border,
	},
	dangerButtonText: {
		fontSize: 15,
		fontWeight: "600",
		color: colors.error,
	},
	version: {
		fontSize: 12,
		color: colors.textMuted,
		textAlign: "center",
		marginTop: spacing.xl,
	},
});
