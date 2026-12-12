import { z } from "zod";
import { isTimeOption } from "@/lib/constants";

export const trainerSchema = z.object({
  name: z.string().trim().min(2, "Vul een naam in."),
  email: z.string().trim().email("Dit e-mailadres klopt niet."),
  phone: z.string().trim().min(8, "Vul een telefoonnummer in."),
  city: z.string().trim().min(2, "Vul een woonplaats of postcode in."),
  maxTravelMinutes: z.coerce
    .number({ invalid_type_error: "Vul de reistijd in minuten in." })
    .int()
    .min(0, "De reistijd kan niet negatief zijn.")
    .max(300, "Houd de voorkeur onder de 300 minuten."),
  specialties: z.string().trim().optional().default(""),
  icsUrl: z
    .string()
    .trim()
    .optional()
    .default("")
    .refine(
      (value) => !value || value.startsWith("/api/demo-ics/") || /^https?:\/\/\S+$/i.test(value),
      "Plak een http-link of laat het veld leeg.",
    ),
});

const dateRowSchema = z
  .object({
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Kies een datum."),
    startTime: z.string().refine(isTimeOption, "Kies een starttijd."),
    endTime: z.string().refine(isTimeOption, "Kies een eindtijd."),
    city: z.string().trim().default(""),
    venue: z.string().trim().default(""),
    override: z.boolean().default(false),
  })
  .superRefine((row, ctx) => {
    if (row.startTime >= row.endTime) {
      ctx.addIssue({ code: "custom", message: "De eindtijd moet na de starttijd liggen." });
    }
    if (row.override && row.city.trim().length < 2) {
      ctx.addIssue({ code: "custom", message: "Vul de plaats voor deze datum in." });
    }
  });

export const requestSchema = z.object({
  clientName: z.string().trim().min(2, "Vul de opdrachtgever in."),
  title: z.string().trim().min(2, "Vul de titel van de training in."),
  defaultCity: z.string().trim().min(2, "Vul de standaardplaats in."),
  defaultVenue: z.string().trim().optional().default(""),
  dates: z.array(dateRowSchema).min(1, "Voeg minstens een datum toe.").max(12, "Twaalf datums is het maximum."),
});

export type RequestInput = z.infer<typeof requestSchema>;
