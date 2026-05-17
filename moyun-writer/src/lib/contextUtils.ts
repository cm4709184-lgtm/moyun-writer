import type { Chapter } from '@/types'

export function estimateTokens(text: string): number {
  var cnChars = (text.match(/[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]/g) || []).length
  var enChars = text.length - cnChars
  return Math.round(cnChars * 1.5 + enChars / 4)
}

export function estimateProjectContextToken(chapters: Chapter[]): number {
  var total = 0
  for (var i = 0; i < chapters.length; i++) {
    var ch = chapters[i]
    total += ch.title.length
    if (ch.content) total += estimateTokens(ch.content)
  }
  return total
}
