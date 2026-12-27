import { PermissionsAndroid, Platform } from 'react-native'

export async function requestBluetooth() {
  if (Platform.OS !== 'android') return true // iOS asks on its own

  const { BLUETOOTH_SCAN, BLUETOOTH_CONNECT, ACCESS_FINE_LOCATION } =
    PermissionsAndroid.PERMISSIONS
  const needed =
    Number(Platform.Version) >= 31
      ? [BLUETOOTH_SCAN, BLUETOOTH_CONNECT]
      : [ACCESS_FINE_LOCATION]

  const result = await PermissionsAndroid.requestMultiple(needed)
  return needed.every((name) => result[name] === PermissionsAndroid.RESULTS.GRANTED)
}
