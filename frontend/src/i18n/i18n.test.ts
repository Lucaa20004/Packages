import { describe, expect, it } from 'vitest'
import { LANGUAGES } from './languages'
import { amountForInput, formatPrice, translate } from './translate'

type Tree = { [key: string]: string | Tree }

function keys(tree: Tree, prefix = ''): string[] {
  return Object.entries(tree).flatMap(([k, v]) => {
    const path = prefix ? `${prefix}.${k}` : k
    if (typeof v === 'string') return [path]
    if ('other' in v) return [path] // plural forms count as one message
    return keys(v, path)
  })
}

function placeholders(text: string): string[] {
  return [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort()
}

function texts(tree: Tree, key: string): string[] {
  const value = key.split('.').reduce<string | Tree>((node, part) => (node as Tree)[part], tree)
  return typeof value === 'string' ? [value] : Object.values(value as Record<string, string>)
}

const english = LANGUAGES[0].messages as unknown as Tree

describe('language files', () => {
  for (const language of LANGUAGES.slice(1)) {
    const messages = language.messages as unknown as Tree

    it(`${language.name} has exactly the same messages as English`, () => {
      expect(keys(messages).sort()).toEqual(keys(english).sort())
    })

    it(`${language.name} keeps every {placeholder}`, () => {
      for (const key of keys(english)) {
        const expected = new Set(texts(english, key).flatMap(placeholders))
        for (const text of texts(messages, key)) {
          for (const name of placeholders(text)) expect(expected, `${key}: {${name}}`).toContain(name)
        }
        const translated = new Set(texts(messages, key).flatMap(placeholders))
        expect([...translated].sort(), key).toEqual([...expected].sort())
      }
    })

    it(`${language.name} has every plural form its language needs`, () => {
      const rules = new Intl.PluralRules(language.locale)
      for (const key of keys(english)) {
        const value = key.split('.').reduce<string | Tree>((node, part) => (node as Tree)[part], messages)
        if (typeof value === 'string') continue
        for (const form of rules.resolvedOptions().pluralCategories) {
          if (form === 'zero' || form === 'two' || form === 'many') continue
          expect(value, `${key} needs "${form}"`).toHaveProperty(form)
        }
      }
    })
  }
})

describe('translate', () => {
  const ro = LANGUAGES[1].messages
  it('picks Romanian plural forms', () => {
    expect(translate(ro, english, 'ro-RO', 'hub.count', { count: 1 })).toBe('1 colet')
    expect(translate(ro, english, 'ro-RO', 'hub.count', { count: 3 })).toBe('3 colete')
    expect(translate(ro, english, 'ro-RO', 'hub.count', { count: 25 })).toBe('25 de colete')
  })
  it('falls back to the key when a message is missing', () => {
    expect(translate(ro, english, 'ro-RO', 'does.not.exist')).toBe('does.not.exist')
  })
})

describe('numbers', () => {
  it('formats prices per language', () => {
    expect(formatPrice('85.50', 'de-DE')).toMatch(/^85,50\s€$/)
    expect(formatPrice('85.50', 'ro-RO')).toMatch(/^85,50\s(€|EUR)$/)
    expect(formatPrice('1234.5', 'en-GB')).toBe('€1,234.50')
  })
  it('puts amounts back into inputs with the right decimal separator', () => {
    expect(amountForInput('85.50', 'de-DE')).toBe('85,50')
    expect(amountForInput('85.00', 'ro-RO')).toBe('85')
    expect(amountForInput('12.50', 'en-GB')).toBe('12.50')
    expect(amountForInput(null, 'en-GB')).toBe('')
    expect(amountForInput('7.50', 'de-DE', false)).toBe('7,5')
  })
})
