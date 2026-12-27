import colors from '../theme/colors.json'

const COLOR = new RegExp(`(^|\\s)text-(${Object.keys(colors).join('|')})(\\s|/|$)`)
const FONT = /(^|\s)font-(sans|medium|semibold|bold|heavy)(\s|$)/
const SIZE = /(^|\s)text-(title|figure|panel|xs|sm|base|lg|xl|\dxl|\[\d+px\])(\s|$)/

export function withTextDefaults(className = ''): string {
  const defaults = [
    FONT.test(className) ? null : 'font-sans',
    COLOR.test(className) ? null : 'text-ink',
    SIZE.test(className) ? null : 'text-base',
  ]
  return [...defaults, className].filter(Boolean).join(' ')
}
