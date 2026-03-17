import { useEffect } from "react";
import { Stack, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { ShareIntentProvider, useShareIntentContext } from "expo-share-intent";
import * as Notifications from "expo-notifications";
import * as SplashScreen from "expo-splash-screen";
import { colors } from "../src/theme";
import { initStorage } from "../src/store/storage";

export { ErrorBoundary } from "expo-router";

export const unstable_settings = {
	initialRouteName: "(tabs)",
};

SplashScreen.preventAutoHideAsync();

function ShareIntentHandler() {
	const router = useRouter();
	const { hasShareIntent } = useShareIntentContext();

	useEffect(() => {
		if (hasShareIntent) {
			// Delay to ensure navigator is fully mounted (warm start)
			const timer = setTimeout(() => {
				router.push("/upload?source=share");
			}, 150);
			return () => clearTimeout(timer);
		}
	}, [hasShareIntent]);

	return null;
}

export default function RootLayout() {
	useEffect(() => {
		(async () => {
			await initStorage();
			Notifications.requestPermissionsAsync();
			SplashScreen.hideAsync();
		})();
	}, []);

	return (
		<ShareIntentProvider
			options={{
				debug: __DEV__,
				resetOnBackground: true,
			}}
		>
			<GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.background }}>
				<StatusBar style="light" />
				<ShareIntentHandler />
				<Stack
					screenOptions={{
						headerStyle: { backgroundColor: colors.background },
						headerTintColor: colors.text,
						contentStyle: { backgroundColor: colors.background },
						headerShadowVisible: false,
					}}
				>
					<Stack.Screen name="(tabs)" options={{ headerShown: false }} />
					<Stack.Screen
						name="upload"
						options={{
							presentation: "modal",
							title: "Upload",
							headerShown: false,
						}}
					/>
				</Stack>
			</GestureHandlerRootView>
		</ShareIntentProvider>
	);
}
