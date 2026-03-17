import { useState, useEffect, useCallback } from 'react'
import { api } from '../api/client'

export function useExperiment(id: string | null) {
  const [experiment, setExperiment] = useState<any>(null)
  const [iterations, setIterations] = useState<any[]>([])
  const [loading, setLoading] = useState(false)

  const refresh = useCallback(async () => {
    if (!id) return
    setLoading(true)
    try {
      const [exp, iters] = await Promise.all([
        api.experiments.get(id),
        api.experiments.iterations(id),
      ])
      setExperiment(exp)
      setIterations(iters)
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    refresh()
  }, [refresh])

  return { experiment, iterations, loading, refresh }
}
