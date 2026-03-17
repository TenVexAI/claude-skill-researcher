import { useEffect, useState, useCallback } from 'react'
import { wsManager } from '../api/websocket'

export function useWebSocket() {
  const [connected, setConnected] = useState(false)
  const [events, setEvents] = useState<any[]>([])

  useEffect(() => {
    wsManager.connect()
    setConnected(true)

    const unsub = wsManager.subscribe((event) => {
      setEvents(prev => [...prev.slice(-100), event])
    })

    return () => {
      unsub()
      wsManager.disconnect()
      setConnected(false)
    }
  }, [])

  const sendHint = useCallback((hint: string) => {
    wsManager.send({ type: 'hint', hint })
  }, [])

  return { connected, events, sendHint }
}
