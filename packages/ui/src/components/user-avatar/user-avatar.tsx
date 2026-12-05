import { Avatar } from '../ui'

export interface UserAvatarProps {
  user: { name: string; avatarSrc?: string }
  size: 'xs' | 'sm' | 'md'
}

export function UserAvatar({ user, size }: UserAvatarProps) {
  return (
    <Avatar.Root size={size}>
      {user.avatarSrc ? <Avatar.Image src={user.avatarSrc} alt={user.name} /> : null}
      <Avatar.Fallback name={user.name} />
    </Avatar.Root>
  )
}
