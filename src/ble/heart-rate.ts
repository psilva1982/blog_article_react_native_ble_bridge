import type { BleManager, Device } from 'react-native-ble-plx'

const SERVICE = '0000180d-0000-1000-8000-00805f9b34fb'
const MEASUREMENT = '00002a37-0000-1000-8000-00805f9b34fb'
const CONTROL_POINT = '00002a39-0000-1000-8000-00805f9b34fb'

export function parseHeartRate(base64: string) {
  const bytes = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0))
  const wide = (bytes[0] & 1) === 1 // bit 0: 16-bit value
  if (bytes.length < (wide ? 3 : 2)) return null
  return wide ? bytes[1] | (bytes[2] << 8) : bytes[1]
}

function findSensor(ble: BleManager, signal: AbortSignal) {
  return new Promise<Device>((resolve, reject) => {
    let done = false
    const finish = (settle: () => void) => {
      if (done) return
      done = true
      clearTimeout(timer)
      void ble.stopDeviceScan()
      settle()
    }
    const fail = (reason: unknown) => finish(() => reject(reason))
    const timer = setTimeout(() => fail(new Error('No sensor nearby')), 15_000)
    signal.addEventListener('abort', () => fail(new Error('Cancelled')), { once: true })

    ble
      .startDeviceScan([SERVICE], null, (error, device) => {
        if (error) fail(error)
        else if (device) finish(() => resolve(device))
      })
      .catch(fail)
  })
}

export async function connectSensor(
  ble: BleManager,
  signal: AbortSignal,
  on: { reading: (bpm: number) => void; disconnect: () => void },
) {
  const { id } = await findSensor(ble, signal)
  await ble.connectToDevice(id, { timeout: 10_000 })

  const release = () => ble.cancelDeviceConnection(id).catch(() => {})
  const watcher = ble.onDeviceDisconnected(id, () => {
    watcher.remove()
    signal.removeEventListener('abort', release)
    on.disconnect()
  })
  signal.addEventListener('abort', release, { once: true })

  try {
    if (signal.aborted) throw new Error('Cancelled')
    await ble.discoverAllServicesAndCharacteristicsForDevice(id)
  } catch (error) {
    // without this the sensor stays busy and won't show up in the next scan
    watcher.remove()
    signal.removeEventListener('abort', release)
    await release()
    throw error
  }

  ble.monitorCharacteristicForDevice(id, SERVICE, MEASUREMENT, (_error, item) => {
    const bpm = item?.value ? parseHeartRate(item.value) : null
    if (bpm !== null) on.reading(bpm)
  })

  return {
    // 0x01 in base64: resets the energy expended counter
    resetEnergy: () =>
      ble.writeCharacteristicWithResponseForDevice(id, SERVICE, CONTROL_POINT, 'AQ=='),
  }
}
