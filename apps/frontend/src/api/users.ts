import { apiFetch, withQuery } from "./client";
import { User } from "./types";

export type UpdateUserPayload = {
  email?: string;
  pseudo?: string;
  avatarUrl?: string | null;
};

export function getUsers(): Promise<User[]> {
  return apiFetch<User[]>("/users");
}

// Profil public renvoyé par la recherche (sans email)
export type UserProfile = Pick<User, "id" | "pseudo" | "avatarUrl">;

// Recherche partielle sur le pseudo (2 caractères minimum, 10 résultats max)
export function searchUsers(pseudo: string): Promise<UserProfile[]> {
  return apiFetch<UserProfile[]>(withQuery("/users/search", { pseudo }));
}

export function getUser(): Promise<User> {
  return apiFetch<User>(`/users/me`);
}

export function updateUsers(
  payload: UpdateUserPayload,
  id: string,
): Promise<User> {
  return apiFetch<User>(`/users/me`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export function deleteUser(id: string): Promise<void> {
  return apiFetch(`/users/me`, {
    method: "DELETE",
  });
}
