import { displayName, type User } from '../../types/user'

type AvatarUser = Pick<User, 'firstName' | 'lastName' | 'username' | 'photoUrl'>

export default function UserAvatar({ user, size = 32 }: { user: AvatarUser; size?: number }) {
  const name = displayName(user)
  if (user.photoUrl) {
    return (
      <img
        src={user.photoUrl}
        alt={name}
        width={size}
        height={size}
        className="rounded-full object-cover"
        referrerPolicy="no-referrer"
      />
    )
  }
  return (
    <span
      className="inline-flex items-center justify-center rounded-full bg-brand-gradient font-bold text-white"
      style={{ width: size, height: size, fontSize: size * 0.42 }}
      aria-hidden
    >
      {name.replace('@', '').charAt(0).toUpperCase()}
    </span>
  )
}
