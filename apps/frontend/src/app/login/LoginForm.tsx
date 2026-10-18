"use client";

import { Lock, Mail } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ApiError } from "@/api";
import Button from "@/components/Button";
import Input from "@/components/Input";
import useAuth from "@/hook/useAuth";
import getRedirectPath from "@/utils/getRedirectPath";

type TLoginValues = {
  email: string;
  password: string;
};

type TLoginErrors = Partial<Record<keyof TLoginValues, string>>;

const initialValues: TLoginValues = {
  email: "",
  password: "",
};

const validate = (values: TLoginValues): TLoginErrors => {
  const errors: TLoginErrors = {};

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) {
    errors.email = "Adresse e-mail invalide.";
  }
  if (values.password.length === 0) {
    errors.password = "Le mot de passe est requis.";
  }

  return errors;
};

export default function LoginForm() {
  const [values, setValues] = useState<TLoginValues>(initialValues);
  const [errors, setErrors] = useState<TLoginErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { login } = useAuth();
  const router = useRouter();

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = event.target;
    setValues((previous) => ({ ...previous, [name]: value }));
    setErrors((previous) => ({ ...previous, [name]: undefined }));
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    const validationErrors = validate(values);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    const payload = {
      email: values.email.trim(),
      password: values.password,
    };

    setIsSubmitting(true);
    try {
      await login(payload);
      router.push(getRedirectPath());
    } catch (error) {
      // 400 : mot de passe trop court pour le DTO, donc forcément invalide
      if (
        error instanceof ApiError &&
        (error.status === 401 || error.status === 400)
      ) {
        setFormError("E-mail ou mot de passe incorrect.");
      } else {
        setFormError("La connexion a échoué.");
      }
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <Input
        label="E-mail"
        name="email"
        type="email"
        autoComplete="email"
        placeholder="alice@rollin.paris"
        icon={<Mail />}
        value={values.email}
        onChange={handleChange}
        error={errors.email}
        required
      />
      <Input
        label="Mot de passe"
        name="password"
        type="password"
        autoComplete="current-password"
        icon={<Lock />}
        value={values.password}
        onChange={handleChange}
        error={errors.password}
        required
      />

      {formError && (
        <p role="alert" className="text-center text-label text-error">
          {formError}
        </p>
      )}

      <Button
        content={isSubmitting ? "Connexion en cours…" : "Se connecter"}
        variant="gold"
        type="submit"
        disabled={isSubmitting}
      />

      <p className="text-center text-lead text-foreground">
        Pas encore de compte ?{" "}
        <Link href="/signup" className="text-gold hover:underline">
          Créer un compte
        </Link>
      </p>
    </form>
  );
}
