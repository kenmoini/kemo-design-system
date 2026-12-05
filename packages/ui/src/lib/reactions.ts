export const REACTION_EMOJI = ['👍', '🎉', '❤️', '👀', '🚀'] as const

export type ReactionEmoji = (typeof REACTION_EMOJI)[number]

export interface Reaction {
  emoji: ReactionEmoji
  count: number
  reacted?: boolean // by the viewer
}
