import { Icon } from './icon'

export function Chevron({ back = false }: { back?: boolean }) {
  return <Icon name={back ? 'back' : 'next'} />
}
