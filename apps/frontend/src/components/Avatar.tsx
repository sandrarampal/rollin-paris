import type { User } from "@/api";

type AvatarProps = {
  user: Pick<User, "pseudo" | "avatarUrl">;
  // Classes de taille et de typographie (ex. "size-8 text-label")
  className?: string;
};

// Image de l'avatar, ou initiale du pseudo à défaut
export default function Avatar({ user, className = "" }: AvatarProps) {
  return (
    <span
      className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-gold font-display font-bold text-gold ${className}`}
    >
      {user.avatarUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- URL externe libre, non déclarable dans next.config
        <img src={user.avatarUrl} alt="" className="size-full object-cover" />
      ) : (
        <span aria-hidden>{user.pseudo.charAt(0).toUpperCase()}</span>
      )}
    </span>
  );
}
