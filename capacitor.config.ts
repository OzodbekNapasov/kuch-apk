import type { CapacitorConfig } from "@capacitor/cli";

const devUrl = process.env.CAP_SERVER_URL;

const config: CapacitorConfig = {
  appId: "uz.kuch.app",
  appName: "Kuch",
  webDir: "out",
  ...(devUrl && {
    server: {
      url: devUrl,
      cleartext: devUrl.startsWith("http:"),
    },
  }),
  android: {
    backgroundColor: "#000000",
    allowMixedContent: false,
  },
  plugins: {
    SystemBars: {
      insetsHandling: "css",
      style: "DARK",
    },
    SplashScreen: {
      launchAutoHide: false,
      backgroundColor: "#000000",
      androidScaleType: "CENTER_CROP",
      showSpinner: false,
    },
    LocalNotifications: {
      smallIcon: "ic_stat_kuch",
      iconColor: "#30d158",
    },
  },
};

export default config;
