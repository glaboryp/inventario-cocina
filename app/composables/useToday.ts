export function useToday() {
  const today = useState<string | null>('today', () => null)
  onMounted(() => { today.value = todayLocal() })
  return today
}
