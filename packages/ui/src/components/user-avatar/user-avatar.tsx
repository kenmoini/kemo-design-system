import { Avatar } from '../ui'

export interface UserAvatarProps {
  user: { name: string; avatarSrc?: string }
  size: 'xs' | 'sm' | 'md'
}

export function UserAvatar({ user, size }: UserAvatarProps) {
  return (
    // Literal values, so Panda records each avatar size.
    <Avatar.Root size={size === 'xs' ? 'xs' : size === 'sm' ? 'sm' : 'md'}>
      {user.avatarSrc ? <Avatar.Image src={user.avatarSrc} alt={user.name} /> : null}
      <Avatar.Fallback name={user.name} />
    </Avatar.Root>
  )
}
