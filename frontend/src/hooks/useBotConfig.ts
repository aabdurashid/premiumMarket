import { useQuery } from '@tanstack/react-query'
import { getBotLoginConfig } from '../services/auth.service'

/** Telegram bot username va havolasi (header, footer, bosh sahifa uchun) */
export function useBotConfig() {
  const query = useQuery({
    queryKey: ['auth', 'bot-login-config'],
    queryFn: getBotLoginConfig,
    staleTime: Infinity,
    retry: 1,
  })
  const username = query.data?.botUsername ?? null
  return {
    ...query,
    botUsername: username,
    botUrl: username ? `https://t.me/${username}` : null,
  }
}
