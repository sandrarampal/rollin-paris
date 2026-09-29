import { apiFetch } from "./client";
import { User } from "./types";

export type UpdateUserPayload = {
  email?: string;
  pseudo?: string;
  avatarUrl?: string | null;
};

export function getUsers(): Promise<User[]> {
  return apiFetch<User[]>("/users");
}

export function getUser(id: string): Promise<User> {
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
