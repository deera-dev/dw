import { receive } from './receive'

declare const __SENDERS__: string

type Message = Parameters<typeof receive>[0]
type Env = Omit<Parameters<typeof receive>[1], 'SENDERS'> & { SENDERS?: string }

export default {
  email: (message: Message, env: Env) =>
    receive(message, { ...env, SENDERS: env.SENDERS ?? __SENDERS__ }),
}
