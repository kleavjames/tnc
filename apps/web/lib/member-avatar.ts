const AVATAR_TONES = [
  "bg-primary text-primary-foreground",
  "bg-foreground/75 text-background",
  "bg-primary/70 text-primary-foreground",
  "bg-foreground/55 text-background",
  "bg-primary/45 text-foreground",
] as const;

export function memberInitials(member: {
  firstName: string;
  lastName: string;
}): string {
  return `${member.firstName.charAt(0)}${member.lastName.charAt(0)}`.toUpperCase();
}

export function memberAvatarTone(id: string): string {
  let hash = 0;
  for (const char of id) {
    hash = (hash + char.charCodeAt(0)) % AVATAR_TONES.length;
  }
  return AVATAR_TONES[hash] ?? AVATAR_TONES[0];
}
