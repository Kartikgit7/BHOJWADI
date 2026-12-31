const config = {
  appId: 'com.bhojwadi.masale',
  appName: 'Bhojwadi Masale',
  webDir: 'dist',
  server: {
    androidScheme: 'http',
    cleartext: true,
    allowNavigation: ['192.168.1.3', '127.0.0.1', 'localhost'],
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1500,
      backgroundColor: '#FBF9F5',
    },
  },
};

export default config;
