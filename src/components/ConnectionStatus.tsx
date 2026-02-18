import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { colors, spacing, borderRadius } from "../theme";

interface Props {
	status: "connected" | "disconnected" | "checking";
	domain?: string;
}

export function ConnectionStatus({ status, domain }: Props) {
	const statusColor = status === "connected" ? colors.success : status === "checking" ? colors.accent : colors.error;

	const statusText = status === "connected" ? "Connected" : status === "checking" ? "Checking..." : "Not connected";

	return (
		<View style={styles.container}>
			<View style={[styles.dot, { backgroundColor: statusColor }]} />
			<View style={styles.textContainer}>
				<Text style={styles.statusText}>{statusText}</Text>
				{domain && status === "connected" && (
					<Text style={styles.domain} numberOfLines={1}>
						{domain}
					</Text>
				)}
			</View>
		</View>
	);
}

const styles = StyleSheet.create({
	container: {
		flexDirection: "row",
		alignItems: "center",
		backgroundColor: colors.surface,
		padding: spacing.md,
		borderRadius: borderRadius.md,
		borderWidth: 1,
		borderColor: colors.border,
	},
	dot: {
		width: 10,
		height: 10,
		borderRadius: 5,
		marginRight: spacing.sm,
	},
	textContainer: {
		flex: 1,
	},
	statusText: {
		fontSize: 14,
		fontWeight: "600",
		color: colors.text,
	},
	domain: {
		fontSize: 12,
		color: colors.textMuted,
		marginTop: 2,
	},
});
