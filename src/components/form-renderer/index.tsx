"use client";

import { useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { buildRegistrationSchema, type FormFieldDefinition } from "@/src/lib/validators/dynamic-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { cn } from "@/lib/utils";

type FormRendererProps = {
  fields: FormFieldDefinition[];
  submitLabel?: string;
  onSubmit?: (values: Record<string, unknown>) => Promise<void> | void;
  disabled?: boolean;
  className?: string;
};

export function FormRenderer({
  fields,
  submitLabel = "Register",
  onSubmit,
  disabled,
  className,
}: FormRendererProps) {
  const schema = useMemo(() => buildRegistrationSchema(fields), [fields]);

  const defaultValues = useMemo(() => {
    const values: Record<string, unknown> = {};
    for (const field of fields) {
      values[field.key] = field.type === "CHECKBOX" ? [] : "";
    }
    return values;
  }, [fields]);

  const form = useForm<Record<string, unknown>>({
    resolver: zodResolver(schema),
    defaultValues,
    mode: "onSubmit",
  });

  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors, isSubmitting },
  } = form;
  const values = useWatch({ control }) as Record<string, unknown> | undefined;

  async function handleFormSubmit(values: Record<string, unknown>) {
    setSubmitError(null);
    setSubmitSuccess(null);
    try {
      await onSubmit?.(values);
      if (!onSubmit) {
        setSubmitSuccess("Preview submission is valid.");
      }
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Something went wrong");
    }
  }

  return (
    <form className={cn("space-y-4", className)} onSubmit={handleSubmit(handleFormSubmit)} noValidate>
      {fields.map((field) => {
        const error = errors[field.key]?.message as string | undefined;
        const value = values?.[field.key];

        return (
          <div key={field.key} className="space-y-2">
            <Label htmlFor={field.key}>
              {field.label} {field.required ? <span className="text-destructive">*</span> : null}
            </Label>

            {(field.type === "SHORT_TEXT" || field.type === "EMAIL" || field.type === "PHONE" || field.type === "NUMBER" || field.type === "DATE") && (
              <Input
                id={field.key}
                type={
                  field.type === "EMAIL" ? "email" :
                  field.type === "PHONE" ? "tel" :
                  field.type === "NUMBER" ? "number" :
                  field.type === "DATE" ? "date" : "text"
                }
                placeholder={field.placeholder ?? undefined}
                {...register(field.key)}
              />
            )}

            {field.type === "LONG_TEXT" && (
              <Textarea
                id={field.key}
                placeholder={field.placeholder ?? undefined}
                rows={4}
                {...register(field.key)}
              />
            )}

            {field.type === "DROPDOWN" && (
              <Select
                value={typeof value === "string" ? value : ""}
                onValueChange={(v) => setValue(field.key, v ?? "", { shouldValidate: true })}
              >
                <SelectTrigger id={field.key} className="w-full">
                  <SelectValue placeholder={field.placeholder || "Select an option"} />
                </SelectTrigger>
                <SelectContent>
                  {(field.options ?? []).map((option) => (
                    <SelectItem key={option} value={option}>{option}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}

            {field.type === "RADIO" && (
              <RadioGroup
                value={typeof value === "string" ? value : ""}
                onValueChange={(v) => setValue(field.key, v, { shouldValidate: true })}
                className="gap-2"
              >
                {(field.options ?? []).map((option) => (
                  <label key={option} className="flex items-center gap-2 text-sm text-foreground">
                    <RadioGroupItem value={option} />
                    <span>{option}</span>
                  </label>
                ))}
              </RadioGroup>
            )}

            {field.type === "CHECKBOX" && (
              <div className="space-y-2">
                {(field.options ?? []).map((option) => {
                  const selected = Array.isArray(value) ? value : [];
                  const checked = selected.includes(option);
                  return (
                    <label key={option} className="flex items-center gap-2 text-sm text-foreground">
                      <Checkbox
                        checked={checked}
                        onCheckedChange={(next) => {
                          const current = Array.isArray(value) ? (value as string[]) : [];
                          const updated = next
                            ? Array.from(new Set([...current, option]))
                            : current.filter((v) => v !== option);
                          setValue(field.key, updated, { shouldValidate: true });
                        }}
                      />
                      <span>{option}</span>
                    </label>
                  );
                })}
              </div>
            )}

            {error ? <p className="text-sm text-destructive">{error}</p> : null}
          </div>
        );
      })}

      {submitError ? <p className="text-sm text-destructive" role="alert">{submitError}</p> : null}
      {submitSuccess ? <p className="text-sm text-emerald-700" role="status">{submitSuccess}</p> : null}

      <Button type="submit" disabled={disabled || isSubmitting} className="w-full sm:w-auto">
        {isSubmitting ? "Submitting..." : submitLabel}
      </Button>
    </form>
  );
}


