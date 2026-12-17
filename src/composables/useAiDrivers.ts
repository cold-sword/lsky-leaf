import { ref } from 'vue'
import { client } from '@/api/client.gen'

export interface AiDriver {
  id: number
  name: string
  capabilities: string[]
}

const drivers = ref<AiDriver[]>([])
const loaded = ref(false)

export function useAiDrivers() {
  async function fetchDrivers() {
    if (loaded.value) return
    try {
      const response = await client.get({ url: '/user/ai/drivers' })
      drivers.value = (response.data as any)?.data ?? []
      loaded.value = true
    } catch {
      drivers.value = []
      loaded.value = false
    }
  }

  function driversWithCapability(capability: string): AiDriver[] {
    return drivers.value.filter(d => d.capabilities.includes(capability))
  }

  function resetDrivers() {
    drivers.value = []
    loaded.value = false
  }

  return {
    drivers,
    loaded,
    fetchDrivers,
    driversWithCapability,
    resetDrivers,
  }
}
