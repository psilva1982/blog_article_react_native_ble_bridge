export type Hello = { type: 'hello'; role: 'gateway' | 'client'; token: string }

export type FromGateway =
  | { type: 'reading'; bpm: number; at: number }
  | { type: 'status'; sensor: 'connected' | 'disconnected' }
  | { type: 'ack'; id: string; ok: boolean; error?: string }

export type FromClient = {
  type: 'command'
  id: string
  action: 'reset-energy'
  sentAt: number
}
