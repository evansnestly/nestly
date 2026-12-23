import { describe, expect, it } from "vitest";

import { normalizePhone } from "@/lib/format";
import { sharedContactDetails } from "@/lib/student-privacy";

describe("student privacy", () => {
  it("omits contact details that the student did not choose to share", () => {
    expect(
      sharedContactDetails({ email: "student@example.com", phone: "+254712345678" }, false, false),
    ).toEqual({});
    expect(
      sharedContactDetails({ email: "student@example.com", phone: "+254712345678" }, true, false),
    ).toEqual({ email: "student@example.com" });
    expect(
      sharedContactDetails({ email: "student@example.com", phone: "+254712345678" }, false, true),
    ).toEqual({ phone: "+254712345678" });
  });

  it("normalizes common Kenyan phone formats", () => {
    expect(normalizePhone("0712 345 678")).toBe("+254712345678");
    expect(normalizePhone("254712345678")).toBe("+254712345678");
    expect(normalizePhone("+254 712 345 678")).toBe("+254712345678");
  });
});
