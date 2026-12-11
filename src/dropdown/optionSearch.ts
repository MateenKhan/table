export type DropdownOption = { value: string; related?: string }
export type OptionRange = [start: number, end: number]
export type OptionMatch = { score: number; ranges: OptionRange[]; viaRelated: boolean }
export type OptionSearch = 'fuzzy' | 'contains' | ((query: string, option: string) => number | null)
export type RankedOption = DropdownOption & { ranges: OptionRange[]; viaRelated: boolean }

const EXACT_SCORE = 100_000
const STRICT_SCORE = 10_000
const STARTS_OPTION_SCORE = 100
const STARTS_WORD_SCORE = 80
const CONTAINS_SCORE = 60
const PIECES_SCORE = 40
const PIECES_WORST_GAP = 9
const TYPO_SCORE = 30
const RELATED_SCORE = 20
const FUZZY_FROM_LETTERS = 3
const PIECES_FROM_LETTERS = 2
const TYPO_FROM_LETTERS = 4
const SPAN_PER_LETTER = 3
const SPAN_SLACK = 2
const LETTER_OR_DIGIT = /[\p{L}\p{N}\p{M}]/u
const GAP = ' '

type Word = { start: number; end: number }
type TermMatch = { score: number; ranges: OptionRange[] }

function foldChar(char: string): string {
  const lower = (char.normalize('NFD')[0] ?? char).toLowerCase()[0] ?? GAP
  return LETTER_OR_DIGIT.test(lower) ? lower : GAP
}

export function fold(text: string): string {
  let folded = ''
  for (let i = 0; i < text.length; i += 1) folded += foldChar(text[i])
  return folded
}

function termsOf(query: string): string[] {
  return fold(query).split(GAP).filter(Boolean)
}

function wordsOf(folded: string): Word[] {
  const words: Word[] = []
  let start = -1
  for (let i = 0; i <= folded.length; i += 1) {
    const inWord = i < folded.length && folded[i] !== GAP
    if (inWord && start < 0) start = i
    if (!inWord && start >= 0) {
      words.push({ start, end: i })
      start = -1
    }
  }
  return words
}

function strictMatch(term: string, folded: string, words: Word[]): TermMatch | null {
  const anywhere = folded.indexOf(term)
  if (anywhere < 0) return null
  if (anywhere === 0) return { score: STARTS_OPTION_SCORE, ranges: [[0, term.length]] }
  const word = words.find((candidate) => folded.startsWith(term, candidate.start))
  if (word) return { score: STARTS_WORD_SCORE, ranges: [[word.start, word.start + term.length]] }
  return { score: CONTAINS_SCORE, ranges: [[anywhere, anywhere + term.length]] }
}

function piecesFrom(term: string, folded: string, from: number): number[] | null {
  const longest = term.length * SPAN_PER_LETTER + SPAN_SLACK
  const positions: number[] = []
  let at = from
  for (const letter of term) {
    while (at < folded.length && at - from < longest && folded[at] !== letter) at += 1
    if (at >= folded.length || at - from >= longest) return null
    positions.push(at)
    at += 1
  }
  return positions
}

function toRanges(positions: number[]): OptionRange[] {
  const ranges: OptionRange[] = []
  for (const position of positions) {
    const last = ranges[ranges.length - 1]
    if (last && last[1] === position) last[1] = position + 1
    else ranges.push([position, position + 1])
  }
  return ranges
}

function piecesMatch(term: string, folded: string, words: Word[]): TermMatch | null {
  let best: number[] | null = null
  for (const word of words) {
    if (folded[word.start] !== term[0]) continue
    const positions = piecesFrom(term, folded, word.start)
    if (!positions) continue
    const span = positions[positions.length - 1] - positions[0]
    if (!best || span < best[best.length - 1] - best[0]) best = positions
  }
  if (!best) return null
  const gap = best[best.length - 1] - best[0] + 1 - term.length
  if (gap > term.length) return null
  return { score: PIECES_SCORE - Math.min(gap, PIECES_WORST_GAP), ranges: toRanges(best) }
}

function withinOneEdit(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false
  let previous: number[] = []
  let current = Array.from({ length: b.length + 1 }, (_, j) => j)
  for (let i = 1; i <= a.length; i += 1) {
    const next = [i]
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      let distance = Math.min(current[j] + 1, next[j - 1] + 1, current[j - 1] + cost)
      const swapped = i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]
      if (swapped) distance = Math.min(distance, previous[j - 2] + 1)
      next.push(distance)
    }
    previous = current
    current = next
  }
  return current[b.length] <= 1
}

function typoMatch(term: string, folded: string, words: Word[]): TermMatch | null {
  if (term.length < TYPO_FROM_LETTERS) return null
  for (const word of words) {
    if (folded[word.start] !== term[0]) continue
    const wordLength = word.end - word.start
    for (const length of [term.length, term.length - 1, term.length + 1]) {
      if (length > wordLength) continue
      const prefix = folded.slice(word.start, word.start + length)
      if (withinOneEdit(term, prefix)) return { score: TYPO_SCORE, ranges: [[word.start, word.start + length]] }
    }
  }
  return null
}

function termMatch(term: string, folded: string, words: Word[], fuzzy: boolean): TermMatch | null {
  const strict = strictMatch(term, folded, words)
  if (strict || !fuzzy || term.length < PIECES_FROM_LETTERS) return strict
  return piecesMatch(term, folded, words) ?? typoMatch(term, folded, words)
}

function mergeRanges(ranges: OptionRange[]): OptionRange[] {
  const sorted = [...ranges].sort((a, b) => a[0] - b[0])
  const merged: OptionRange[] = []
  for (const [start, end] of sorted) {
    const last = merged[merged.length - 1]
    if (last && start <= last[1]) last[1] = Math.max(last[1], end)
    else merged.push([start, end])
  }
  return merged
}

export function matchOption(query: string, option: DropdownOption, fuzzy = true): OptionMatch | null {
  const terms = termsOf(query)
  if (terms.length === 0) return { score: 0, ranges: [], viaRelated: false }
  const folded = fold(option.value)
  const words = wordsOf(folded)
  const related = option.related ? fold(option.related) : ''
  const loose = fuzzy && terms.join('').length >= FUZZY_FROM_LETTERS
  const ranges: OptionRange[] = []
  let score = 0
  let strict = true
  let viaRelated = false
  for (const term of terms) {
    const match = termMatch(term, folded, words, loose)
    if (match) {
      score += match.score
      strict = strict && match.score >= CONTAINS_SCORE
      ranges.push(...match.ranges)
      continue
    }
    if (!related.includes(term)) return null
    score += RELATED_SCORE
    strict = false
    viaRelated = true
  }
  const exact = words.map((word) => folded.slice(word.start, word.end)).join(GAP) === terms.join(GAP)
  return { score: score + (strict ? STRICT_SCORE : 0) + (exact ? EXACT_SCORE : 0), ranges: mergeRanges(ranges), viaRelated }
}

export function searchOptions(query: string, options: DropdownOption[], search: OptionSearch = 'fuzzy'): RankedOption[] {
  if (termsOf(query).length === 0) return options.map((option) => ({ ...option, ranges: [], viaRelated: false }))
  const found: Array<{ ranked: RankedOption; score: number; order: number }> = []
  options.forEach((option, order) => {
    if (typeof search === 'function') {
      const score = search(query, option.value)
      if (score !== null) found.push({ ranked: { ...option, ranges: [], viaRelated: false }, score, order })
      return
    }
    const match = matchOption(query, option, search === 'fuzzy')
    if (match) found.push({ ranked: { ...option, ranges: match.ranges, viaRelated: match.viaRelated }, score: match.score, order })
  })
  found.sort((a, b) => b.score - a.score || a.order - b.order)
  return found.map((entry) => entry.ranked)
}

export function existingOption(text: string, options: DropdownOption[]): string | null {
  const wanted = termsOf(text).join(GAP)
  if (!wanted) return null
  return options.find((option) => termsOf(option.value).join(GAP) === wanted)?.value ?? null
}
