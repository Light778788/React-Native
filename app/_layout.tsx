import { Stack } from "expo-router";
import { useEffect } from "react";
import { Linking } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";
import { PaperProvider } from "react-native-paper";
import './styles/global.css'; // Optional, if you're using Tailwind via CSS
import { useRootNavigationState } from 'expo-router';
import { sendLog } from "./logger";
import { ENV } from "@/constants/env";
import { TimeFilterProvider } from "./timefiltercontext";

export default function RootLayout() {
  const router = useRouter();

const navigationState = useRootNavigationState();
if (navigationState?.key === null) {
  return null; // Wait for router to load before rendering
}
  useEffect(() => {
    const handleDeepLink = async ({ url }: { url: string }) => {
      if (url.startsWith("autocloud://oauth-callback")) {
        console.log("🔗 Deep Link URL:", url);

        const fragment = url.split("#")[1];
        if (!fragment) return;

        const params = Object.fromEntries(new URLSearchParams(fragment));
        const accessToken = params.access_token;
        const instanceUrl = params.instance_url;
        const refreshToken = params.refresh_token;
        const issuedAt = params.issued_at;

        if (accessToken && instanceUrl) {
          try {
            const res = await fetch(`${instanceUrl}/services/oauth2/userinfo`, {
              headers: { Authorization: `Bearer ${accessToken}` },
            });

            const userInfo = await res.json();

            await AsyncStorage.multiSet([
              ["username", userInfo.email],
              ["accessToken", accessToken],
              ["instanceUrl", instanceUrl],
              ["refreshToken", refreshToken ?? ""],
              ["issuedAt", issuedAt ?? ""],
            ]);
            
             ENV === 'dev'
              ?  console.log("✅ Deep link login success, routing to /home")
              : sendLog('info', `"✅ Deep link login success ${userInfo.email}, routing to /home"`);


           
            router.replace("/home");
          } catch (err) {
             ENV === 'dev'
              ? console.error("❌ Failed to fetch user info:", err)
              : sendLog('error', `❌ Failed to fetch user info: ${err}`);    

            router.replace("/auth/webviewlogin");
          }
        }
      }
    };

    const subscription = Linking.addEventListener("url", handleDeepLink);
    Linking.getInitialURL().then((url) => {
      if (url) handleDeepLink({ url });
    });

    return () => subscription.remove();
  }, [router]);

  return (
    <TimeFilterProvider>
    <PaperProvider>
      <Stack
      screenOptions={{
    headerShown: false,
    animation: "slide_from_right",
    gestureDirection: "horizontal",
    animationTypeForReplace: "pop",
  }}
  // 👇 Prevent router from crashing on unknown deep links
  // initialRouteName="splash" 
      />
    </PaperProvider>
    </TimeFilterProvider>
  );
}
