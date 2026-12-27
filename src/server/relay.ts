import { timingSafeEqual } from 'node:crypto'
import { WebSocketServer, WebSocket } from 'ws'
import type { FromClient, FromGateway, Hello } from '../protocol'

const tokens = {
  gateway: process.env.GATEWAY_TOKEN ?? '',
  client: process.env.CLIENT_TOKEN ?? '',
}
if (!tokens.gateway || !tokens.client) throw new Error('Set both GATEWAY_TOKEN and CLIENT_TOKEN')

const same = (a: string, b: string) => {
  const [x, y] = [Buffer.from(a), Buffer.from(b)]
  return x.length === y.length && timingSafeEqual(x, y)
}

type Message = Hello | FromGateway | FromClient

function authorize(message: Message): Hello['role'] | null {
  if (message.type !== 'hello' || typeof message.token !== 'string') return null
  if (message.role !== 'gateway' && message.role !== 'client') return null
  return same(message.token, tokens[message.role]) ? message.role : null
}

let gateway: WebSocket | null = null
let lastStatus: FromGateway = { type: 'status', sensor: 'disconnected' }
const clients = new Set<WebSocket>()

const send = (socket: WebSocket, message: FromGateway | FromClient) =>
  socket.send(JSON.stringify(message))

const broadcast = (message: FromGateway) => {
  if (message.type === 'status') lastStatus = message
  for (const client of clients) send(client, message)
}

const server = new WebSocketServer({
  port: Number(process.env.PORT ?? 8080),
  maxPayload: 4096,
})

server.on('connection', (socket) => {
  let role: Hello['role'] | null = null
  let alive = true

  const deadline = setTimeout(() => role ?? socket.terminate(), 5_000)
  const heartbeat = setInterval(() => {
    if (!alive) return socket.terminate()
    alive = false
    socket.ping()
  }, 15_000)

  socket.on('pong', () => { alive = true })
  socket.on('error', () => socket.terminate())

  socket.on('message', (data) => {
    let message: Message
    try {
      message = JSON.parse(data.toString())
      if (typeof message?.type !== 'string') throw new Error('missing type')
    } catch {
      return socket.close(1007, 'Invalid message')
    }

    if (role === null) {
      role = authorize(message)
      if (!role) return socket.close(1008, 'Unauthorized')

      if (role === 'gateway') {
        gateway?.close(4000, 'Replaced by another gateway')
        gateway = socket
      } else {
        clients.add(socket)
        send(socket, lastStatus)
      }
      return
    }

    if (role === 'client' && message.type === 'command') {
      if (gateway?.readyState === WebSocket.OPEN) return send(gateway, message)
      return send(socket, {
        type: 'ack', id: message.id, ok: false, error: 'gateway-offline',
      })
    }

    if (
      socket === gateway &&
      (message.type === 'reading' || message.type === 'status' || message.type === 'ack')
    ) {
      broadcast(message)
    }
  })

  socket.on('close', () => {
    clearTimeout(deadline)
    clearInterval(heartbeat)
    clients.delete(socket)
    if (socket === gateway) {
      gateway = null
      broadcast({ type: 'status', sensor: 'disconnected' })
    }
  })
})
