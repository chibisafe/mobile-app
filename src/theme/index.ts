export const colors = {
	background: "#0f1117",
	surface: "#1a1d24",
	surfaceLight: "#252830",
	primary: "#0f4a8c",
	primaryLight: "#8bc5ed",
	accent: "#ead961",
	text: "#e8eaed",
	textMuted: "#9ca3af",
	border: "#2d3139",
	error: "#ef4444",
	success: "#22c55e",
} as const;

export const spacing = {
	xs: 4,
	sm: 8,
	md: 16,
	lg: 24,
	xl: 32,
	xxl: 48,
} as const;

export const typography = {
	title: {
		fontSize: 24,
		fontWeight: "700" as const,
		color: colors.text,
	},
	subtitle: {
		fontSize: 18,
		fontWeight: "600" as const,
		color: colors.text,
	},
	body: {
		fontSize: 16,
		fontWeight: "400" as const,
		color: colors.text,
	},
	caption: {
		fontSize: 13,
		fontWeight: "400" as const,
		color: colors.textMuted,
	},
	label: {
		fontSize: 14,
		fontWeight: "500" as const,
		color: colors.textMuted,
	},
} as const;

export const borderRadius = {
	sm: 6,
	md: 10,
	lg: 16,
	xl: 24,
} as const;
