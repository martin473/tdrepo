import { describe, expect, it } from "vitest";

import { passwordSchema, registerSchema } from "@/modules/auth/schemas";

describe("passwordSchema", () => {
  it("accepts a strong password", () => {
    expect(passwordSchema.safeParse("SecurePass12").success).toBe(true);
  });

  it("rejects short passwords", () => {
    expect(passwordSchema.safeParse("Short1").success).toBe(false);
  });

  it("requires mixed case and number", () => {
    expect(passwordSchema.safeParse("alllowercase12").success).toBe(false);
    expect(passwordSchema.safeParse("ALLUPPERCASE12").success).toBe(false);
    expect(passwordSchema.safeParse("NoNumbersHere").success).toBe(false);
  });
});

describe("registerSchema", () => {
  it("validates register payload", () => {
    const result = registerSchema.safeParse({
      email: "user@example.com",
      username: "artist_1",
      password: "SecurePass12",
    });
    expect(result.success).toBe(true);
  });
});
