import { describe, expect, it } from 'vitest'
import { existingOption, matchOption, searchOptions, type DropdownOption } from './optionSearch'

const NAMES = [
  'Plywood — Commercial (MR)',
  'Plywood — BWR',
  'Plywood — BWP / marine',
  'Plywood — Gurjan',
  'Engineered board — MDF',
  'Engineered board — HMR MDF (moisture resistant)',
  'Mirror — 5 mm clear',
  'Hammer finish handle',
  'sq ft',
  'Square tube',
]
const OPTIONS: DropdownOption[] = NAMES.map((value) => ({ value }))
const found = (query: string, search?: Parameters<typeof searchOptions>[2]) =>
  searchOptions(query, OPTIONS, search).map((option) => option.value)

describe('searchOptions', () => {
  it('returns every option in its own order for an empty query', () => {
    expect(found('')).toEqual(NAMES)
    expect(found('  — ')).toEqual(NAMES)
  })

  it('ignores case, punctuation and word order', () => {
    expect(found('BWR')).toEqual(['Plywood — BWR'])
    expect(found('bwr ply')).toEqual(['Plywood — BWR'])
    expect(found('board mdf')).toEqual(['Engineered board — MDF', 'Engineered board — HMR MDF (moisture resistant)'])
  })

  it('ranks exact, then start of the option, then start of a word, then anywhere', () => {
    expect(found('sq')[0]).toBe('sq ft')
    expect(found('sq ft')[0]).toBe('sq ft')
    const ranked = searchOptions('m', [{ value: 'Hammer' }, { value: 'Board MDF' }, { value: 'Mirror' }, { value: 'm' }]).map((o) => o.value)
    expect(ranked).toEqual(['m', 'Mirror', 'Board MDF', 'Hammer'])
  })

  it('finds pieces of words and a one-letter slip, below the straight matches', () => {
    expect(found('plywd')).toEqual(NAMES.filter((name) => name.startsWith('Plywood')))
    expect(found('hmrmdf')).toEqual(['Engineered board — HMR MDF (moisture resistant)'])
    expect(found('egnrd brd')).toEqual(['Engineered board — MDF', 'Engineered board — HMR MDF (moisture resistant)'])
    expect(found('gurjen')).toEqual(['Plywood — Gurjan'])
    expect(found('sq tb')).toEqual(['Square tube'])
    expect(found('en brd')[0]).toBe('Engineered board — MDF')
    expect(found('pylwood gurjan')).toEqual(['Plywood — Gurjan'])
    const mixed = searchOptions('mirr', [{ value: 'Mrror edge' }, { value: 'Wall mirror' }]).map((o) => o.value)
    expect(mixed).toEqual(['Wall mirror', 'Mrror edge'])
  })

  it('keeps short queries and the contains-only style free of loose matches', () => {
    expect(found('mr')).toEqual(['Plywood — Commercial (MR)', 'Engineered board — HMR MDF (moisture resistant)'])
    expect(found('plywd', 'contains')).toEqual([])
    expect(found('zzz')).toEqual([])
  })

  it('marks the letters that matched', () => {
    const [straight] = searchOptions('bwr', OPTIONS)
    expect(straight.ranges).toEqual([[10, 13]])
    const pieces = matchOption('plywd', { value: 'Plywood' })
    expect(pieces?.ranges).toEqual([[0, 4], [6, 7]])
  })

  it('searches the related text when the option itself does not match', () => {
    const options = [{ value: 'Gurjan', related: 'Boards and sheet goods · Greenply' }, { value: 'Hinge', related: 'Hardware' }]
    const ranked = searchOptions('boards', options)
    expect(ranked.map((o) => o.value)).toEqual(['Gurjan'])
    expect(ranked[0].viaRelated).toBe(true)
    expect(searchOptions('gur green', options).map((o) => o.value)).toEqual(['Gurjan'])
  })

  it('matches text that has no upper and lower case', () => {
    const options = [{ value: 'प्लाईवुड — कमर्शियल' }, { value: '合板 18' }]
    expect(searchOptions('कमर्शियल', options).map((o) => o.value)).toEqual(['प्लाईवुड — कमर्शियल'])
    expect(searchOptions('合板', options).map((o) => o.value)).toEqual(['合板 18'])
  })

  it('uses the match rule a page supplies', () => {
    const byLength = (query: string, option: string) => (option.length === query.length ? 1 : null)
    expect(found('12345', byLength)).toEqual(['sq ft'])
  })
})

describe('existingOption', () => {
  it('treats different capitals, spacing and punctuation as the same entry', () => {
    expect(existingOption('Sq  Ft', OPTIONS)).toBe('sq ft')
    expect(existingOption('plywood bwr', OPTIONS)).toBe('Plywood — BWR')
    expect(existingOption('sq', OPTIONS)).toBeNull()
    expect(existingOption('  ', OPTIONS)).toBeNull()
  })
})
