"use client";

import { Lock, Mail, User } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { ApiError } from "@/api";
import Button from "@/components/Button";
import Input from "@/components/Input";
import useAuth from "@/hook/useAuth";
import withRedirectParam from "@/utils/withRedirectParam";

type TSignupValues = {
  pseudo: string;
  email: string;
  password: string;
  confirmPassword: string;
};

type TSignupErrors = Partial<Record<keyof TSignupValues, string>>;

const initialValues: TSignupValues = {
  pseudo: "",
  email: "",
  password: "",
  confirmPassword: "",
};

const validate = (values: TSignupValues): TSignupErrors => {
  const errors: TSignupErrors = {};

  if (values.pseudo.trim().length < 2) {
    errors.pseudo = "Le pseudo doit contenir au moins 2 caractères.";
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) {
    errors.email = "Adresse e-mail invalide.";
  }
  if (values.password.length < 8) {
    errors.password = "Le mot de passe doit contenir au moins 8 caractères.";
  }
  if (values.confirmPassword !== values.password) {
    errors.confirmPassword = "Les mots de passe ne correspondent pas.";
  }

  return errors;
};

export default function SignupForm() {
  const [values, setValues] = useState<TSignupValues>(initialValues);
  const [errors, setErrors] = useState<TSignupErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { register } = useAuth();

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
      pseudo: values.pseudo.trim(),
      email: values.email.trim(),
      password: values.password,
    };

    setIsSubmitting(true);
    try {
      // La redirection est faite par AuthGuard, vers la page demandée avant
      // la connexion (paramètre redirect) ou /dashboard
      await register(payload);
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        setErrors({
          email: "Un compte existe déjà avec cette adresse e-mail.",
        });
      } else {
        setFormError("L'inscription a échoué.");
      }
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <Input
        label="Pseudo"
        name="pseudo"
        autoComplete="username"
        placeholder="Alice"
        icon={<User />}
        value={values.pseudo}
        onChange={handleChange}
        error={errors.pseudo}
        required
      />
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
        autoComplete="new-password"
        icon={<Lock />}
        hint="8 caractères minimum"
        value={values.password}
        onChange={handleChange}
        error={errors.password}
        required
      />
      <Input
        label="Confirmer le mot de passe"
        name="confirmPassword"
        type="password"
        autoComplete="new-password"
        icon={<Lock />}
        value={values.confirmPassword}
        onChange={handleChange}
        error={errors.confirmPassword}
        required
      />

      {formError && (
        <p role="alert" className="text-center text-label text-error">
          {formError}
        </p>
      )}

      <Button
        content={isSubmitting ? "Création en cours…" : "Créer mon compte"}
        variant="gold"
        type="submit"
        disabled={isSubmitting}
      />

      <p className="text-center text-lead text-foreground">
        Déjà un compte ?{" "}
        <Link
          href={withRedirectParam("/login")}
          className="text-gold underline underline-offset-4"
        >
          Se connecter
        </Link>
      </p>
    </form>
  );
}
