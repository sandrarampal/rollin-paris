import { ApiError } from "@/api";

// Message affiché par les formulaires du profil (infos, mot de passe)
export default function profileErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.code === "INVALID_CURRENT_PASSWORD")
      return "Mot de passe actuel incorrect.";
    if (error.code === "EMAIL_TAKEN") return "Cet email est déjà utilisé.";
    if (error.status === 400) return error.message;
  }
  return "L'enregistrement a échoué.";
}
