// Loại cảm xúc — khớp với ReactionTypes ở backend (reaction.constants.ts)
export const ReactionType = {
  OK: 'OK', // Thích
  LOVE_IT: 'LOVE_IT', // Yêu thích
  U_FUNNY: 'U_FUNNY', // Haha
  WOW: 'WOW', // Wow
  SAD: 'SAD', // Buồn
  NOT_OK: 'NOT_OK' // Phẫn nộ
}

export const ReactionOn = {
  POST: 'POST',
  COMMENT: 'COMMENT'
}

// Thứ tự hiển thị giống Facebook: Thích, Yêu thích, Haha, Wow, Buồn, Phẫn nộ
export const REACTIONS = [
  { type: ReactionType.OK, emoji: '👍', vi: 'Thích', en: 'Like', color: '#2078f4' },
  { type: ReactionType.LOVE_IT, emoji: '❤️', vi: 'Yêu thích', en: 'Love', color: '#f33e58' },
  { type: ReactionType.U_FUNNY, emoji: '😆', vi: 'Haha', en: 'Haha', color: '#e8a10c' },
  { type: ReactionType.WOW, emoji: '😮', vi: 'Wow', en: 'Wow', color: '#e8a10c' },
  { type: ReactionType.SAD, emoji: '😢', vi: 'Buồn', en: 'Sad', color: '#e8a10c' },
  { type: ReactionType.NOT_OK, emoji: '😡', vi: 'Phẫn nộ', en: 'Angry', color: '#e9710f' }
]

export const reactionMeta = type => REACTIONS.find(r => r.type === type) || null
