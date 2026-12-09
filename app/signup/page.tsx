"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { signupSchema, type SignupInput } from "@/src/lib/validators/auth";

type SignupFields = SignupInput & { logo?: FileList };

export default function SignupPage() {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<SignupFields>({
    resolver: zodResolver(signupSchema),
    defaultValues: { name: "", email: "", phone: "", password: "", description: "" },
  });

  const logoRegister = register("logo");

  async function onSubmit(values: SignupFields) {
    setServerError(null);
    const formData = new FormData();
    formData.set("name", values.name);
    formData.set("email", values.email);
    formData.set("phone", values.phone);
    formData.set("password", values.password);
    formData.set("description", values.description ?? "");
    const file = values.logo?.[0];
    if (file) formData.set("logo", file);

    const res = await fetch("/api/auth/signup", { method: "POST", body: formData });
    const body = await res.json().catch(() => null);

    if (!res.ok) {
      const fields = body?.error?.fields as Record<string, string[]> | undefined;
      if (fields) {
        for (const [key, messages] of Object.entries(fields)) {
          if (key in values || key === "logo") {
            setError(key as keyof SignupFields, { message: messages[0] });
          }
        }
      }
      setServerError(body?.error?.message ?? "Something went wrong");
      return;
    }

    router.push("/dashboard");
    router.refresh();
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-zinc-50 px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-8 shadow-sm">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-zinc-500">Evently</p>
        <h1 className="mt-3 text-2xl font-semibold tracking-tight text-zinc-950">Create your organization</h1>
        <p className="mt-2 text-sm text-zinc-600">Start hosting events and managing registrations.</p>

        <form className="mt-8 space-y-4" onSubmit={handleSubmit(onSubmit)} noValidate>
          <Field label="Organization name" error={errors.name?.message}>
            <input {...register("name")} type="text" autoComplete="organization" className={inputClass(errors.name)} placeholder="Acme Events" />
          </Field>

          <Field label="Email" error={errors.email?.message}>
            <input {...register("email")} type="email" autoComplete="email" className={inputClass(errors.email)} placeholder="you@example.com" />
          </Field>

          <Field label="Phone" error={errors.phone?.message}>
            <input {...register("phone")} type="tel" autoComplete="tel" className={inputClass(errors.phone)} placeholder="+91 98765 43210" />
          </Field>

          <Field label="Password" error={errors.password?.message}>
            <div className="relative">
              <input
                {...register("password")}
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                className={inputClass(errors.password, "pr-16")}
                placeholder="At least 8 characters"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-zinc-600 hover:text-zinc-900"
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </Field>

          <Field label="Description (optional)" error={errors.description?.message}>
            <textarea {...register("description")} rows={3} className={inputClass(errors.description)} placeholder="What does your organization do?" />
          </Field>

          <Field label="Logo (optional)" error={errors.logo?.message as string | undefined}>
            <input
              {...logoRegister}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="block w-full text-sm text-zinc-700 file:mr-4 file:rounded-full file:border-0 file:bg-zinc-100 file:px-4 file:py-2 file:text-sm file:font-medium file:text-zinc-900 hover:file:bg-zinc-200"
              onChange={(e) => {
                logoRegister.onChange(e);
                const file = e.target.files?.[0];
                setLogoPreview(file ? URL.createObjectURL(file) : null);
              }}
            />
            {logoPreview ? (
              <Image src={logoPreview} alt="Logo preview" width={64} height={64} unoptimized className="mt-3 h-16 w-16 rounded-lg object-cover border border-zinc-200" />
            ) : null}
          </Field>

          {serverError ? <p className="text-sm text-red-600" role="alert">{serverError}</p> : null}

          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex h-11 w-full items-center justify-center rounded-full bg-zinc-900 px-6 text-sm font-medium text-white transition-colors hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? "Creating account..." : "Create account"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-zinc-600">
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-zinc-900 underline underline-offset-4">
            Log in
          </Link>
        </p>
      </div>
    </main>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-zinc-800">{label}</span>
      {children}
      {error ? <span className="mt-1.5 block text-sm text-red-600">{error}</span> : null}
    </label>
  );
}

function inputClass(error: unknown, extra = "") {
  return `block w-full rounded-lg border px-3 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 outline-none transition focus:border-zinc-500 focus:ring-2 focus:ring-zinc-200 ${
    error ? "border-red-400" : "border-zinc-300"
  } ${extra}`;
}
