import type { Hello } from './protocol'

type Options<In> = {
  url: string
  role: Hello['role']
  token: string
  onOpen?: () => void
  onMessage: (message: In) => void
}

export function openLink<In, Out>({ url, role, token, onOpen, onMessage }: Options<In>) {
  let socket: WebSocket
  let timer: ReturnType<typeof setTimeout>
  let attempt = 0
  let closed = false

  const connect = () => {
    socket = new WebSocket(url)
    socket.onopen = () => {
      attempt = 0
      socket.send(JSON.stringify({ type: 'hello', role, token } satisfies Hello))
      onOpen?.()
    }
    socket.onmessage = (event) => onMessage(JSON.parse(String(event.data)) as In)
    socket.onclose = (event) => {
      // 1008: token refused. 4000: another gateway took over. Retrying is pointless.
      if (closed || event.code === 1008 || event.code === 4000) return
      const wait = Math.min(1_000 * 2 ** attempt++, 30_000)
      timer = setTimeout(connect, wait / 2 + Math.random() * (wait / 2))
    }
  }

  connect()

  return {
    send(message: Out) {
      if (socket.readyState !== WebSocket.OPEN) return false
      socket.send(JSON.stringify(message))
      return true
    },
    close() {
      closed = true
      clearTimeout(timer)
      socket.close()
    },
  }
}
