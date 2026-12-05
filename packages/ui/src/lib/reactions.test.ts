import { expect, it } from 'vitest'
import { REACTION_EMOJI } from './reactions'

it('lists the five reactions', () => {
  expect(REACTION_EMOJI).toEqual(['👍', '🎉', '❤️', '👀', '🚀'])
})
