export function restoreCase(read: string, written: string): string {
  const start = written.toLowerCase().indexOf(read.toLowerCase())
  return read && start >= 0 ? written.slice(start, start + read.length) : read
}
