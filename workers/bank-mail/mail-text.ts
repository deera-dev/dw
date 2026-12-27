import type { Email } from 'postal-mime'

const ENTITIES: Record<string, string> = {
  nbsp: ' ',
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
}

function decode(text: string): string {
  return text.replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (entity, name: string) => {
    if (!name.startsWith('#')) return ENTITIES[name.toLowerCase()] ?? entity
    const code = /^#x/i.test(name)
      ? Number.parseInt(name.slice(2), 16)
      : Number(name.slice(1))
    return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : ' '
  })
}

function fromHtml(html: string): string {
  return decode(
    html
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/<(style|script|head|title)\b[\s\S]*?<\/\1\s*>/gi, '')
      .replace(/\s+/g, ' ')
      .replace(/<(br|\/?(?:p|div|tr|td|th|li|table|h[1-6]))\b[^>]*>/gi, '\n')
      .replace(/<[^>]*>/g, ''),
  )
}

export function linesOf({ html, text }: Email): string[] {
  return (html ? fromHtml(html) : (text ?? ''))
    .split(/\r?\n/)
    .map((line) => line.replace(/[\s\u00a0]+/g, ' ').trim())
    .filter((line) => line !== '' && line !== ':')
}

export function fieldOf(lines: string[], labels: string[]): string | null {
  for (const label of labels) {
    const wanted = label.toLowerCase()
    for (const [index, line] of lines.entries()) {
      const [name = '', ...rest] = line.split(':')
      if (name.trim().toLowerCase() !== wanted) continue
      const value = rest.join(':').trim() || lines[index + 1]?.replace(/^:\s*/, '')
      if (value) return value
    }
  }
  return null
}
