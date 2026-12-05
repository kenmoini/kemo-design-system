const counts = new Intl.NumberFormat('en-GB')

export function formatCount(n: number): string {
  return counts.format(n)
}
