// Zod schema for the place-order request (prices are never sent).
import { z } from "zod";
import { BRANCHES } from "./service";

export const placeOrderSchema = z
  .object({
    idempotencyKey: z.uuid(),
    lines: z
      .array(
        z.object({
          name: z.string().trim().min(1).max(60),
          recipe: z.unknown(),
          quantity: z.number().int().min(1).max(10),
        }),
      )
      .min(1, { error: "Your tray is empty." })
      .max(20),
    fulfilment: z.enum(["pickup", "delivery"]),
    branchId: z.enum(BRANCHES.map((b) => b.id) as [string, ...string[]]).optional(),
    scheduledFor: z.iso.datetime().nullable().optional(),
    locationId: z.uuid().optional(),
    payment: z.object({
      choice: z.enum(["gcash", "maya", "coins"]),
      phone: z.string().max(20).optional(),
      otp: z.string().max(6).optional(),
    }),
    beansRequested: z.number().int().min(0).max(1_000_000),
    /** What the screen showed; if the server's total differs, the order is refused. */
    expectedAmountDueCentavos: z.number().int().min(0),
  })
  .refine((v) => (v.fulfilment === "pickup" ? !!v.branchId : !!v.locationId), {
    error: "Choose a branch or a delivery address.",
  });

export type PlaceOrderInput = z.infer<typeof placeOrderSchema>;
