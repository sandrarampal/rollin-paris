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
  return apiFetch<User>(`/users/${id}`);
}

export function updateUsers(
  payload: UpdateUserPayload,
  id: string,
): Promise<User> {
  return apiFetch<User>(`/users/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export function deleteUser(id: string): Promise<void> {
  return apiFetch(`/users/${id}`, {
    method: "DELETE",
  });
}
