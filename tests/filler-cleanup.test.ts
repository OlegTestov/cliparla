import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { cleanSpeechText } from '../src/shared/filler-cleanup'

describe('final speech cleanup', () => {
  const cases = [
    [
      'removes a Russian mid-sentence hesitation',
      'Проверь, э-э, запасной ключ.',
      'Проверь запасной ключ.'
    ],
    [
      'capitalizes after a removed sentence opener',
      'Дождись ответа. Э, отдельно проверь дату.',
      'Дождись ответа. Отдельно проверь дату.'
    ],
    ['removes an ellipsis with an English hesitation', 'Hmm... let me think.', 'Let me think.'],
    ['removes an ellipsis with a Russian hesitation', 'Э-э... ну ладно.', 'Ну ладно.'],
    ['removes other punctuation after an opening hesitation', 'Um: okay.', 'Okay.'],
    ['keeps punctuation before an opening hesitation', 'Wait... um, okay.', 'Wait... Okay.'],
    [
      'capitalizes after a hesitation inside an opening guillemet',
      '«Э, нет», — сказал он.',
      '«Нет», — сказал он.'
    ],
    [
      'capitalizes after a hesitation inside an opening straight quote',
      '"Um, okay," she said.',
      '"Okay," she said.'
    ],
    ['keeps the spacing after a closing straight quote', 'Say "go" um, now.', 'Say "go" now.'],
    [
      'collapses a repeated Russian word',
      'Возьми коробку для для карандашей.',
      'Возьми коробку для карандашей.'
    ],
    ['collapses a repeated English word', 'Read the the news.', 'Read the news.'],
    ['keeps repeated one-letter words', 'и и', 'и и'],
    ['keeps consecutive uses of that', 'I know that that is true.', 'I know that that is true.'],
    ['keeps the past perfect with had', 'She had had enough.', 'She had had enough.'],
    ['keeps repeated Russian affirmations', 'да да, конечно', 'да да, конечно'],
    ['keeps repeated Russian negations', 'нет нет', 'нет нет'],
    ['keeps repeated Russian intensifiers', 'очень очень хорошо', 'очень очень хорошо'],
    ['keeps repeated English intensifiers', 'very very good', 'very very good'],
    ['keeps repeated English farewells', 'bye bye', 'bye bye'],
    ['keeps repeated Russian laughter', 'ха ха', 'ха ха'],
    ['keeps repeated Spanish affirmations', 'sí sí', 'sí sí'],
    [
      'keeps repeated words on the exception list regardless of case',
      'VERY VERY good',
      'VERY VERY good'
    ],
    [
      'removes all listed Russian sounds',
      'Э, ээ, э-э, Э-Э-Э, эм, Эмм, ммм, мм, хм, а-а, зажги свет.',
      'Зажги свет.'
    ],
    [
      'removes all listed English sounds',
      'Um, umm, uh, uhh, er, erm, ehm, hmm, send the draft.',
      'Send the draft.'
    ],
    ['removes the Spanish hesitation mmm', 'Mmm, revisa el mapa.', 'Revisa el mapa.'],
    ['keeps Spanish tag questions', 'Vale, ¿eh? Nos vemos.', 'Vale, ¿eh? Nos vemos.'],
    ['keeps the Spanish variant ehh', 'Vale, ¿ehh? Nos vemos.', 'Vale, ¿ehh? Nos vemos.'],
    [
      'leaves sounds inside words',
      'Эмоция, Эмма, umbrella, her, hermano, shehm, эмоция2, Э5.',
      'Эмоция, Эмма, umbrella, her, hermano, shehm, эмоция2, Э5.'
    ],
    [
      'keeps meaning-bearing discourse words',
      'Ну вот этот файл там, как бы он ни назывался, то есть черновик этого типа.',
      'Ну вот этот файл там, как бы он ни назывался, то есть черновик этого типа.'
    ],
    [
      'limits stutter cleanup to exact words with one space',
      'да, да; очень-очень; Да да; я я; дом  дом; код кодовый; кто-то то; 42 42.',
      'да, да; очень-очень; Да да; я я; дом  дом; код кодовый; кто-то то; 42 42.'
    ],
    [
      'collapses repeat runs between punctuation',
      'Цвет: синий синий синий? Sí, revisa revisa.',
      'Цвет: синий? Sí, revisa.'
    ],
    [
      'repairs adjacent punctuation and preserves paragraph breaks',
      ', Э, , начнём,  ммм !\n\nЭто, эм,  нетрудно, эм.',
      'Начнём!\n\nЭто нетрудно.'
    ],
    [
      'repairs spacing and comma runs in text with a hesitation',
      'Свет погас , , а я, э, ещё  работаю .',
      'Свет погас, а я ещё работаю.'
    ],
    ['returns empty text for only hesitation sounds', 'Э, эмм.', '']
  ]

  for (const [name, raw, expected] of cases) {
    it(name, () => assert.equal(cleanSpeechText(raw, true), expected))
  }

  it('cleans a hesitation and a stutter late in a long dictation', () => {
    const beginning = 'Возьми блокнот и запиши адрес мастерской. '.repeat(20)
    assert.equal(
      cleanSpeechText(`${beginning}Э, проверь проверь номер дома.`, true),
      `${beginning}Проверь номер дома.`
    )
  })

  it('returns the original text byte for byte when disabled', () => {
    const raw = '  Э, проверь, эм, папку для для фото.\n\nUm, wait.  '
    assert.equal(cleanSpeechText(raw, false), raw)
  })
})
