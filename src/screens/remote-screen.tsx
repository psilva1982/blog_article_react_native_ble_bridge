import { useEffect, useRef, useState } from 'react'
import { Button, Text, View } from 'react-native'
import { openLink } from '../link'
import type { FromClient, FromGateway } from '../protocol'

type Link = ReturnType<typeof openLink<FromGateway, FromClient>>

export function RemoteScreen({ url, token }: { url: string; token: string }) {
  const link = useRef<Link | null>(null)
  const pending = useRef<string | null>(null)
  const [bpm, setBpm] = useState<number | null>(null)
  const [online, setOnline] = useState(false)
  const [result, setResult] = useState('')

  useEffect(() => {
    const current = openLink<FromGateway, FromClient>({
      url,
      token,
      role: 'client',
      onMessage: (message) => {
        if (message.type === 'reading') setBpm(message.bpm)
        if (message.type === 'status') setOnline(message.sensor === 'connected')
        if (message.type === 'ack' && message.id === pending.current) {
          setResult(message.ok ? 'Feito' : `Falhou: ${message.error}`)
        }
      },
    })
    link.current = current
    return () => current.close()
  }, [url, token])

  const reset = () => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`
    pending.current = id
    const sent = link.current?.send({
      type: 'command', id, action: 'reset-energy', sentAt: Date.now(),
    })
    setResult(sent ? 'Aguardando o sensor' : 'Sem conexão')
  }

  return (
    <View>
      <Text>{online && bpm !== null ? `${bpm} bpm` : 'Sensor fora do ar'}</Text>
      <Button title="Zerar energia gasta" onPress={reset} />
      <Text>{result}</Text>
    </View>
  )
}
