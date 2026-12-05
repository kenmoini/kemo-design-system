import { Box } from '../../../styled-system/jsx'
import { Prose } from '../../components/prose/prose'
import type { ForumBlock } from './types'

export function PostBody({ blocks }: { blocks: ForumBlock[] }) {
  return (
    <Box maxW="40rem">
      <Prose blocks={blocks} size="sm" />
    </Box>
  )
}
