import type { BleManager } from 'react-native-ble-plx'
import { connectSensor } from './ble/heart-rate'
import { openLink } from './link'
import type { FromClient, FromGateway } from './protocol'

const MAX_AGE = 5_000

export function startGateway(
  ble: BleManager,
  options: { url: string; token: string; onStatus: (text: string) => void },
) {
  let sensor: Awaited<ReturnType<typeof connectSensor>> | null = null
  let retry: ReturnType<typeof setTimeout>
  const stop = new AbortController()
  const seen = new Set<string>()

  const link = openLink<FromClient, FromGateway>({
    ...options,
    role: 'gateway',
    onOpen: () => reportStatus(),
    onMessage: (command) => void run(command),
  })

  function reportStatus() {
    link.send({ type: 'status', sensor: sensor ? 'connected' : 'disconnected' })
    options.onStatus(sensor ? 'Sensor conectado' : 'Procurando o sensor')
  }

  async function run({ id, action, sentAt }: FromClient) {
    const reply = (ok: boolean, error?: string) =>
      link.send({ type: 'ack', id, ok, error })

    if (action !== 'reset-energy') return reply(false, 'unknown-action')
    if (Math.abs(Date.now() - sentAt) > MAX_AGE) return reply(false, 'expired')
    if (seen.has(id)) return reply(false, 'duplicate')
    seen.add(id)
    setTimeout(() => seen.delete(id), 2 * MAX_AGE)
    if (!sensor) return reply(false, 'sensor-offline')

    try {
      await sensor.resetEnergy()
      reply(true)
    } catch {
      reply(false, 'write-failed')
    }
  }

  async function connect() {
    try {
      const connected = await connectSensor(ble, stop.signal, {
        reading: (bpm) => link.send({ type: 'reading', bpm, at: Date.now() }),
        disconnect: lost,
      })
      if (stop.signal.aborted) return
      sensor = connected
      reportStatus()
    } catch {
      lost()
    }
  }

  function lost() {
    sensor = null
    if (stop.signal.aborted) return
    reportStatus()
    clearTimeout(retry)
    retry = setTimeout(connect, 3_000)
  }

  void connect()

  return () => {
    stop.abort()
    clearTimeout(retry)
    link.close()
  }
}
