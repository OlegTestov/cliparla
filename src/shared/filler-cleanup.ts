const WORD_CHARACTER = String.raw`[\p{L}\p{M}\p{N}-]`
const REPEATED_WORD = new RegExp(
  String.raw`(?<!${WORD_CHARACTER})((?:\p{L}\p{M}*){2,})(?: \1)+(?!${WORD_CHARACTER})`,
  'gu'
)
// These words can repeat for grammar or emphasis.
const REPEAT_EXCEPTIONS = new Set(['that', 'had', 'да', 'нет', 'очень', 'very', 'bye', 'ха', 'sí'])
const HESITATION_SOUNDS = [
  'э-э-э|э-э|э|ээ|эм|эмм|ммм|мм|хм|а-а',
  'um|umm|uh|uhh|er|erm|ehm|hmm',
  'mmm'
].join('|')
const HESITATION = String.raw`(?<!${WORD_CHARACTER})(?:${HESITATION_SOUNDS})(?!${WORD_CHARACTER})`
const PAUSE_SEPARATOR = String.raw`[ \t,]`
const OPENING_PAUSE_SEPARATOR = String.raw`[ \t,.;:!?…–—]`
// Straight quotes can also close a quote, so use the preceding character to identify openers.
const SENTENCE_START = /(?<=^|[.!?…\r\n¿¡«“‘]|(?:^|[\s([{¿¡:–—])")/u.source

function hesitationRun(separator: string): string {
  return `${PAUSE_SEPARATOR}*${HESITATION}(?:${separator}+${HESITATION})*${separator}*`
}

const PAUSE = new RegExp(
  String.raw`(?<!${PAUSE_SEPARATOR})(?:(${SENTENCE_START})${hesitationRun(OPENING_PAUSE_SEPARATOR)}|${hesitationRun(PAUSE_SEPARATOR)})(\p{L})?`,
  'giu'
)

export function cleanSpeechText(text: string, enabled: boolean): string {
  if (!enabled) return text

  // Match stutters before punctuation and spacing changes can create new apparent repeats.
  const withoutRepeats = text.replace(REPEATED_WORD, (repeat: string, word: string) =>
    REPEAT_EXCEPTIONS.has(word.toLowerCase()) ? repeat : word
  )
  const cleaned = withoutRepeats.replace(
    PAUSE,
    (pause: string, start: string | undefined, first: string | undefined, offset: number) => {
      const before = withoutRepeats[offset - 1] ?? ''
      const after = first ?? withoutRepeats[offset + pause.length] ?? ''
      const sentenceStart = start !== undefined
      const space =
        before &&
        after &&
        !(sentenceStart && before === '"') &&
        !/[([«“‘\r\n¿¡]/u.test(before) &&
        !/[,.;:!?…)\]}»”\r\n]/u.test(after)
      return (space ? ' ' : '') + (sentenceStart ? (first?.toUpperCase() ?? '') : (first ?? ''))
    }
  )

  if (cleaned === withoutRepeats) return cleaned
  if (/^[\s,.;:!?…]*$/u.test(cleaned)) return ''
  return cleaned
    .replace(/,(?: *,)+/g, ',')
    .replace(/^[ \t]*, */gm, '')
    .replace(/ {2,}/g, ' ')
    .replace(/ +(?=[,.;:!?…])/g, '')
    .trim()
}
