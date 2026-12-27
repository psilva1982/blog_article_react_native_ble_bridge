import { useKeepAwake } from 'expo-keep-awake'
import { useEffect, useState } from 'react'
import { Text, View } from 'react-native'
import { BleManager } from 'react-native-ble-plx'
import { requestBluetooth } from '../ble/permissions'
import { startGateway } from '../gateway'

const ble = new BleManager() // a single one for the whole app

export function GatewayScreen({ url, token }: { url: string; token: string }) {
  const [status, setStatus] = useState('Iniciando')
  useKeepAwake()

  useEffect(() => {
    let stop: (() => void) | undefined
    let cancelled = false

    const adapter = ble.onStateChange(async (state) => {
      if (state !== 'PoweredOn') return setStatus(`Bluetooth: ${state}`)
      adapter.remove()
      if (!(await requestBluetooth())) return setStatus('Sem permissão')
      if (!cancelled) stop = startGateway(ble, { url, token, onStatus: setStatus })
    }, true)

    return () => {
      cancelled = true
      adapter.remove()
      stop?.()
    }
  }, [url, token])

  return (
    <View>
      <Text>{status}</Text>
    </View>
  )
}
