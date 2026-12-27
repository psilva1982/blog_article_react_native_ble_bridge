import { StatusBar } from 'expo-status-bar'
import { StyleSheet, Text, View } from 'react-native'
import { GatewayScreen } from './src/screens/gateway-screen'
import { RemoteScreen } from './src/screens/remote-screen'

const role = process.env.EXPO_PUBLIC_ROLE
const url = process.env.EXPO_PUBLIC_RELAY_URL
const token = process.env.EXPO_PUBLIC_TOKEN

function CurrentScreen() {
  if (!url || !token) return <Text>Preencha o arquivo .env.local</Text>
  if (role === 'gateway') return <GatewayScreen url={url} token={token} />
  return <RemoteScreen url={url} token={token} />
}

export default function App() {
  return (
    <View style={styles.container}>
      <CurrentScreen />
      <StatusBar style="auto" />
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center' },
})
