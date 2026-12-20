import React, { useEffect } from 'react';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { pawveraTheme } from '../theme/pawvera';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  useEffect(() => {
    SplashScreen.hideAsync();
  }, []);

  return (
    <>
      <StatusBar style="dark"  />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: pawveraTheme.colors.cream },
        }}
      />
    </>
  );
}
