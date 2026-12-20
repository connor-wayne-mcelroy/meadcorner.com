import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';

SplashScreen.preventAutoHideAsync();

SplashScreen.setOptions({
  duration: 500,
  fade: true,
});

export function SplashScreenController() {

  useEffect(() => {
    setTimeout(() => {
      SplashScreen.hideAsync();
    }, 400);
  }, []);

  return null;
}
