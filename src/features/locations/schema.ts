// Zod schema for the saved-location form (shared by UI and server).
import { z } from "zod";

const text = (label: string, max: number) =>
  z
    .string()
    .trim()
    .min(1, { error: `Enter the ${label}.` })
    .max(max, { error: `Keep the ${label} under ${max} characters.` });

export const locationSchema = z.object({
  label: z.enum(["home", "office", "campus", "other"]),
  name: text("name", 30),
  addressLine: text("address", 120),
  barangay: text("barangay", 60),
  city: text("city", 60),
  landmark: z
    .string()
    .trim()
    .max(80, { error: "Keep the landmark under 80 characters." })
    .optional(),
  makeDefault: z.boolean(),
});

export type LocationInput = z.infer<typeof locationSchema>;
