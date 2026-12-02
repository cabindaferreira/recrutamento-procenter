import type { User } from "@/types";

type Role = User["role"];

export interface CreateUserPayload {
  firstName: string;
  lastName: string;
  email: string;
  role?: Role;
  /** "invite" emails a link, "set" uses password */
  method: "invite" | "set";
  password?: string;
}

export interface UpdateUserPayload {
  firstName?: string;
  lastName?: string;
  email?: string;
  role?: Role;
}

async function request<T>(
  input: string,
  init: RequestInit | undefined,
  fallback: string,
): Promise<T> {
  const res = await fetch(input, init);
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err as { error?: string }).error ?? fallback);
  }
  return res.json() as Promise<T>;
}

function json(method: string, body?: unknown): RequestInit {
  return {
    method,
    headers: { "Content-Type": "application/json" },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  };
}

export function fetchUsers(): Promise<User[]> {
  return request("/api/users", undefined, "Falha ao obter os utilizadores");
}

export function createUser(
  payload: CreateUserPayload,
): Promise<{ success: true; reactivated?: boolean }> {
  return request("/api/users", json("POST", payload), "Falha ao criar o utilizador");
}

export function updateUser(
  id: number,
  payload: UpdateUserPayload,
): Promise<User> {
  return request(`/api/users/${id}`, json("PATCH", payload), "Falha ao atualizar o utilizador");
}

export async function deleteUser(id: number): Promise<void> {
  await request(`/api/users/${id}`, { method: "DELETE" }, "Falha ao remover o utilizador");
}

export async function sendPasswordResetLink(id: number): Promise<void> {
  await request(
    `/api/users/${id}/password-reset`,
    { method: "POST" },
    "Falha ao enviar o link de reposição",
  );
}

export async function setUserPassword(
  id: number,
  password: string,
): Promise<void> {
  await request(
    `/api/users/${id}/password`,
    json("POST", { password }),
    "Falha ao definir a palavra-passe",
  );
}
