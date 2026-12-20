import * as Location from 'expo-location';
import * as ImagePicker from 'expo-image-picker';
import { GeoCoords } from '../src/types/app';


export async function getCurrentCoords(): Promise<GeoCoords | null> {
  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== 'granted') return null;

  const pos = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.Balanced,
  });

  return {
    latitude: pos.coords.latitude,
    longitude: pos.coords.longitude,
  };
}

export async function pickAnimalPhoto(useCamera = false): Promise<string | null> {
  const perm = useCamera
    ? await ImagePicker.requestCameraPermissionsAsync()
    : await ImagePicker.requestMediaLibraryPermissionsAsync();

  if (!perm.granted) return null;

  const result = useCamera
    ? await ImagePicker.launchCameraAsync({ quality: 0.7, allowsEditing: true })
    : await ImagePicker.launchImageLibraryAsync({ quality: 0.7, allowsEditing: true });

  if (result.canceled || !result.assets[0]) return null;
  return result.assets[0].uri;
}
