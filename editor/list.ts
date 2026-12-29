const ROMAN = [[1000, 'm'], [900, 'cm'], [500, 'd'], [400, 'cd'], [100, 'c'], [90, 'xc'], [50, 'l'], [40, 'xl'], [10, 'x'], [9, 'ix'], [5, 'v'], [4, 'iv'], [1, 'i']] as const

// 1. a. i.를 되풀이한다. 글자를 다 쓰면 z 다음 aa처럼 자릿수를 늘린다.
export function orderedLabel(n: number, depth: number): string {
  const style = depth % 3
  if (!style || n < 1) return String(n)

  let label = ''
  if (style === 1) for (; n > 0; n = Math.floor((n - 1) / 26)) label = String.fromCharCode(97 + ((n - 1) % 26)) + label
  else for (const [value, numeral] of ROMAN) for (; n >= value; n -= value) label += numeral
  return label
}

export const itemsOf = (list: any): any[] => list.getChildren('ListItem')

export function startOf(state: any, list: any): number {
  const mark = itemsOf(list)[0].getChild('ListMark')
  return parseInt(state.doc.sliceString(mark.from, mark.to), 10)
}
