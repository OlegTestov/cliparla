import { GoogleGenAI, Type } from '@google/genai'

export type Part = string | { inlineData: { mimeType: string; data: string } }

/** One streamed piece of a reply; `blocked` carries the reason when Google refused the content. */
export interface ModelChunk {
  text?: string
  blocked?: string
}

/** The slice of the Gemini SDK model that this service uses. */
export interface GenerativeModelLike {
  generateContent(parts: Part[], signal: AbortSignal): Promise<ModelChunk>
  generateContentStream(parts: Part[], signal: AbortSignal): Promise<AsyncIterable<ModelChunk>>
}

export interface RequestOptions {
  /** Aborts the HTTP request after this many milliseconds. */
  timeout: number
}

/** Asks the model for JSON that follows a schema (structured output). */
export interface JsonOutput {
  responseMimeType: 'application/json'
  responseSchema: {
    type: Type
    properties: Record<string, { type: Type }>
    propertyOrdering: string[]
    required: string[]
  }
}

export const SOURCE_AND_TRANSLATION: JsonOutput = {
  responseMimeType: 'application/json',
  responseSchema: {
    type: Type.OBJECT,
    properties: { source: { type: Type.STRING }, translation: { type: Type.STRING } },
    propertyOrdering: ['source', 'translation'],
    required: ['source', 'translation']
  }
}

export type ModelFactory = (
  apiKey: string,
  modelName: string,
  requestOptions: RequestOptions,
  output?: JsonOutput
) => GenerativeModelLike

const BLOCKING_FINISH = new Set([
  'SAFETY',
  'PROHIBITED_CONTENT',
  'BLOCKLIST',
  'SPII',
  'RECITATION',
  'IMAGE_SAFETY'
])

interface SdkResponse {
  text?: string
  promptFeedback?: { blockReason?: string }
  candidates?: Array<{ finishReason?: string }>
}

function toChunk(response: SdkResponse): ModelChunk {
  const text = response.text
  if (text) return { text }
  const finish = response.candidates?.[0]?.finishReason
  const blocked =
    response.promptFeedback?.blockReason ?? (BLOCKING_FINISH.has(finish ?? '') ? finish : undefined)
  return blocked ? { blocked: String(blocked) } : {}
}

export const defaultModelFactory: ModelFactory = (apiKey, modelName, requestOptions, output) => {
  const ai = new GoogleGenAI({ apiKey })
  const request = (parts: Part[], signal: AbortSignal) => ({
    model: modelName,
    contents: parts,
    config: {
      httpOptions: { timeout: requestOptions.timeout },
      abortSignal: signal,
      automaticContinuation: false,
      ...(output ?? {})
    }
  })
  return {
    generateContent: async (parts, signal) =>
      toChunk(await ai.models.generateContent(request(parts, signal))),
    generateContentStream: async (parts, signal) => {
      const stream = await ai.models.generateContentStream(request(parts, signal))
      return (async function* () {
        for await (const response of stream) yield toChunk(response)
      })()
    }
  }
}
