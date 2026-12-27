import type { BleManager } from 'react-native-ble-plx'
import { afterAll, beforeAll, expect, test, vi } from 'vitest'
import { startGateway } from './gateway'
import { openLink } from './link'
import type { FromClient, FromGateway } from './protocol'

const PORT = 18_080
const url = `ws://127.0.0.1:${PORT}`

type Monitor = (error: null, item: { value: string }) => void

function createFakeSensor() {
  const writes: string[] = []
  let notify: Monitor = () => {}
  const ble = {
    startDeviceScan: async (_ids: string[], _options: null, found: (error: null, device: { id: string }) => void) =>
      found(null, { id: 'sensor' }),
    stopDeviceScan: async () => {},
    connectToDevice: async () => {},
    cancelDeviceConnection: async () => {},
    onDeviceDisconnected: () => ({ remove() {} }),
    discoverAllServicesAndCharacteristicsForDevice: async () => {},
    monitorCharacteristicForDevice: (_id: string, _service: string, _item: string, listener: Monitor) => {
      notify = listener
    },
    writeCharacteristicWithResponseForDevice: async (...args: string[]) => {
      writes.push(args[3])
    },
  }
  return {
    ble: ble as unknown as BleManager,
    writes,
    beat: (bpm: number) => notify(null, { value: btoa(String.fromCharCode(0, bpm)) }),
  }
}

function openClient() {
  const messages: FromGateway[] = []
  const link = openLink<FromGateway, FromClient>({
    url,
    role: 'client',
    token: 'client-token',
    onMessage: (message) => messages.push(message),
  })
  return { link, messages }
}

const command = (id: string, sentAt = Date.now()): FromClient => ({
  type: 'command',
  id,
  action: 'reset-energy',
  sentAt,
})

beforeAll(async () => {
  vi.stubEnv('PORT', String(PORT))
  vi.stubEnv('GATEWAY_TOKEN', 'gateway-token')
  vi.stubEnv('CLIENT_TOKEN', 'client-token')
  await import('./server/relay')
})

afterAll(() => vi.unstubAllEnvs())

test('answers gateway-offline when there is no gateway', async () => {
  const { link, messages } = openClient()
  await vi.waitFor(() => expect(messages).toContainEqual({ type: 'status', sensor: 'disconnected' }))

  link.send(command('early'))

  await vi.waitFor(() =>
    expect(messages).toContainEqual({ type: 'ack', id: 'early', ok: false, error: 'gateway-offline' }),
  )
  link.close()
})

test('refuses a wrong token', async () => {
  const socket = new WebSocket(url)
  const closed = new Promise<number>((resolve) => {
    socket.onclose = (event) => resolve(event.code)
  })
  socket.onopen = () =>
    socket.send(JSON.stringify({ type: 'hello', role: 'client', token: 'wrong' }))

  expect(await closed).toBe(1008)
})

test('carries readings one way and commands the other', async () => {
  const sensor = createFakeSensor()
  const { link, messages } = openClient()
  const stop = startGateway(sensor.ble, { url, token: 'gateway-token', onStatus: () => {} })
  await vi.waitFor(() => expect(messages).toContainEqual({ type: 'status', sensor: 'connected' }))

  sensor.beat(72)
  await vi.waitFor(() =>
    expect(messages).toContainEqual({ type: 'reading', bpm: 72, at: expect.any(Number) }),
  )

  link.send(command('fresh'))
  await vi.waitFor(() => expect(messages).toContainEqual({ type: 'ack', id: 'fresh', ok: true }))
  link.send(command('fresh'))
  link.send(command('old', Date.now() - 60_000))
  await vi.waitFor(() => {
    expect(messages).toContainEqual({ type: 'ack', id: 'fresh', ok: false, error: 'duplicate' })
    expect(messages).toContainEqual({ type: 'ack', id: 'old', ok: false, error: 'expired' })
  })
  expect(sensor.writes).toEqual(['AQ=='])

  stop()
  link.close()
})
