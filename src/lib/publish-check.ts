export type PublishCheckInput = {
  endAt: string | Date;
  ticketCategories: { quantity: number }[];
  formFields: { type: string; key: string }[];
};

export type PublishRule = {
  key: "ticket" | "endDate" | "emailField";
  ok: boolean;
  label: string;
  message: string;
  fixTab: "tickets" | "form" | "details";
};

export function getPublishRules(input: PublishCheckInput, now = new Date()): PublishRule[] {
  const hasTicket = input.ticketCategories.some((c) => c.quantity > 0);
  const endAt = input.endAt instanceof Date ? input.endAt : new Date(input.endAt);
  const endInFuture = !Number.isNaN(endAt.getTime()) && endAt > now;
  const hasEmail = input.formFields.some((f) => f.type === "EMAIL" || f.key === "email");

  return [
    {
      key: "ticket",
      ok: hasTicket,
      label: "At least one ticket category with quantity above 0",
      message: "Add at least one ticket category with a quantity above 0 before publishing.",
      fixTab: "tickets",
    },
    {
      key: "endDate",
      ok: endInFuture,
      label: "Event end date is in the future",
      message: "Set an end date in the future before publishing.",
      fixTab: "details",
    },
    {
      key: "emailField",
      ok: hasEmail,
      label: "Registration form includes an email field",
      message: "Add an email field to the registration form before publishing.",
      fixTab: "form",
    },
  ];
}

export function getPublishFailureMessage(input: PublishCheckInput, now = new Date()): string | null {
  const failed = getPublishRules(input, now).find((r) => !r.ok);
  return failed?.message ?? null;
}
