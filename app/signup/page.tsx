"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { signupSchema, type SignupInput } from "@/src/lib/validators/auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";

type SignupFields = SignupInput & { logo?: FileList };

export default function SignupPage() {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const [otpMessage, setOtpMessage] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [sendingOtp, setSendingOtp] = useState(false);

  const {
    register,
    handleSubmit,
    setError,
    getValues,
    trigger,
    formState: { errors, isSubmitting },
  } = useForm<SignupFields>({
    resolver: zodResolver(signupSchema),
    defaultValues: { name: "", email: "", phone: "", password: "", description: "", otp: "" },
  });

  const logoRegister = register("logo");

  async function sendOtp() {
    setServerError(null);
    setOtpMessage(null);
    const ok = await trigger(["name", "email", "phone", "password", "description"]);
    if (!ok) return;
    const values = getValues();
    setSendingOtp(true);
    try {
      const res = await fetch("/api/auth/signup/otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: values.name,
          email: values.email,
          phone: values.phone,
          password: values.password,
          description: values.description ?? "",
        }),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        const fields = body?.error?.fields as Record<string, string[]> | undefined;
        if (fields) {
          for (const [key, messages] of Object.entries(fields)) {
            if (key in values) setError(key as keyof SignupFields, { message: messages[0] });
          }
        }
        setServerError(body?.error?.message ?? "Could not send verification code");
        return;
      }
      setOtpMessage("Verification code sent to your email. It expires in 10 minutes.");
    } finally {
      setSendingOtp(false);
    }
  }

  async function onSubmit(values: SignupFields) {
    setServerError(null);
    const formData = new FormData();
    formData.set("name", values.name);
    formData.set("email", values.email);
    formData.set("phone", values.phone);
    formData.set("password", values.password);
    formData.set("description", values.description ?? "");
    formData.set("otp", values.otp);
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
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
      <Card className="w-full max-w-md">
        <CardHeader>
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-muted-foreground">Evently</p>
          <CardTitle className="text-2xl">Create your organization</CardTitle>
          <CardDescription>Start hosting events and managing registrations.</CardDescription>
        </CardHeader>
        <CardContent>
        <form className="space-y-4" onSubmit={handleSubmit(onSubmit)} noValidate>
          <Field label="Organization name" error={errors.name?.message} htmlFor="name">
            <Input id="name" {...register("name")} type="text" autoComplete="organization" aria-invalid={!!errors.name} placeholder="Acme Events" />
          </Field>

          <Field label="Email" error={errors.email?.message} htmlFor="email">
            <Input id="email" {...register("email")} type="email" autoComplete="email" aria-invalid={!!errors.email} placeholder="you@example.com" />
          </Field>

          <Field label="Phone" error={errors.phone?.message} htmlFor="phone">
            <Input id="phone" {...register("phone")} type="tel" autoComplete="tel" aria-invalid={!!errors.phone} placeholder="+91 98765 43210" />
          </Field>

          <Field label="Password" error={errors.password?.message} htmlFor="password">
            <div className="relative">
              <Input
                id="password"
                {...register("password")}
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                aria-invalid={!!errors.password}
                className="pr-16"
                placeholder="At least 8 characters"
              />
              <Button type="button" variant="ghost" size="xs" onClick={() => setShowPassword((v) => !v)} className="absolute right-1.5 top-1/2 -translate-y-1/2" aria-label={showPassword ? "Hide password" : "Show password"}>
                {showPassword ? "Hide" : "Show"}
              </Button>
            </div>
          </Field>

          <Field label="Description (optional)" error={errors.description?.message} htmlFor="description">
            <Textarea id="description" {...register("description")} rows={3} aria-invalid={!!errors.description} placeholder="What does your organization do?" />
          </Field>

          <Field label="Logo (optional)" error={errors.logo?.message as string | undefined} htmlFor="logo">
            <Input
              id="logo"
              {...logoRegister}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="file:mr-4 file:rounded-md file:border-0 file:bg-muted file:px-3 file:py-1 file:text-sm file:font-medium"
              onChange={(e) => {
                logoRegister.onChange(e);
                const file = e.target.files?.[0];
                setLogoPreview(file ? URL.createObjectURL(file) : null);
              }}
            />
            {logoPreview ? (
              <Image src={logoPreview} alt="Logo preview" width={64} height={64} unoptimized className="mt-3 h-16 w-16 rounded-lg object-cover border border-border" />
            ) : null}
          </Field>

          <div className="space-y-2 rounded-lg border p-3">
            <div className="flex items-end gap-2">
              <div className="flex-1 space-y-2">
                <Label htmlFor="otp">Email verification code</Label>
                <Input id="otp" {...register("otp")} inputMode="numeric" autoComplete="one-time-code" aria-invalid={!!errors.otp} placeholder="6-digit code" maxLength={6} />
              </div>
              <Button type="button" variant="outline" onClick={() => void sendOtp()} disabled={sendingOtp || isSubmitting}>
                {sendingOtp ? "Sending..." : "Send code"}
              </Button>
            </div>
            {errors.otp?.message ? <p className="text-sm text-destructive" role="alert">{errors.otp.message}</p> : null}
            {otpMessage ? <p className="text-sm text-muted-foreground">{otpMessage}</p> : null}
          </div>

          {serverError ? <Alert variant="destructive"><AlertDescription>{serverError}</AlertDescription></Alert> : null}

          <Button type="submit" disabled={isSubmitting} className="w-full" size="lg">
            {isSubmitting ? "Creating account..." : "Verify & create account"}
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-muted-foreground">
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-foreground underline underline-offset-4">
            Log in
          </Link>
        </p>
        </CardContent>
      </Card>
    </main>
  );
}

function Field({ label, error, htmlFor, children }: { label: string; error?: string; htmlFor?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
    </div>
  );
}
