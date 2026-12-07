import { checkSignupDuplicate, canDeferSignupVerification } from "./signupDuplicateCheck";

describe("fail-closed registration duplicate check", () => {
  const applicant = {
    name: "Ama Ofori", email: "ama@example.com", phone: "0241234567",
    emergencyContactPhone: "0559876543",
  };
  const previousFetch = global.fetch;

  afterEach(() => {
    global.fetch = previousFetch;
  });

  test("permits signup only after an explicit clear result", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      status: 200, json: async () => ({ code: "CLEAR" }),
    });
    await expect(checkSignupDuplicate(applicant)).resolves.toBe(true);
    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining("/auth/signup-duplicate-check"),
      expect.objectContaining({ method: "POST", cache: "no-store" }),
    );
  });

  test("requires review instead of creating a second account", async () => {
    global.fetch = jest.fn().mockResolvedValue({ status: 409 });
    await expect(checkSignupDuplicate(applicant)).rejects.toMatchObject({
      code: "auth/duplicate-review-required",
    });
  });

  test.each([429, 503])("does not bypass checks after status %s", async status => {
    global.fetch = jest.fn().mockResolvedValue({ status });
    await expect(checkSignupDuplicate(applicant)).rejects.toMatchObject({
      code: "auth/duplicate-check-unavailable",
    });
  });

  test("does not bypass malformed successful server responses", async () => {
    global.fetch = jest.fn().mockResolvedValue({ status: 200, json: async () => ({}) });
    await expect(checkSignupDuplicate(applicant)).rejects.toMatchObject({
      code: "auth/duplicate-check-unavailable",
    });
  });

  test("does not bypass network errors", async () => {
    global.fetch = jest.fn().mockRejectedValue(new Error("offline"));
    await expect(checkSignupDuplicate(applicant)).rejects.toMatchObject({
      code: "auth/duplicate-check-unavailable",
    });
  });
});


test("a full-course trial needs a server-issued permit", async () => {
  const oldFetch = global.fetch;
  try {
    const applicant = {name:"Ama Ofori", email:"ama@example.com", phone:"0241234567", emergencyContactPhone:"0559876543", program:"german", browserId:"browser-123456789", studentCode:"TEST123"};
    global.fetch = jest.fn().mockResolvedValue({status:200,json:async()=>({code:"CLEAR",permit:"a".repeat(48)})});
    await expect(checkSignupDuplicate(applicant)).resolves.toBe("a".repeat(48));
    global.fetch = jest.fn().mockResolvedValue({status:200,json:async()=>({code:"CLEAR"})});
    await expect(checkSignupDuplicate(applicant)).rejects.toMatchObject({code:"auth/duplicate-check-unavailable"});
  } finally { global.fetch = oldFetch; }
});

 test.each([[422,"two valid"],[429,"15 minutes"],[503,"temporarily unavailable"]])("explains HTTP %s with a support reference", async (status, expected) => {
  const oldFetch = global.fetch;
  const reference = "12345678-1234-1234-1234-123456789abc";
  try {
    global.fetch = jest.fn().mockResolvedValue({status,json:async()=>({reference,message:"private backend detail"})});
    await expect(checkSignupDuplicate({})).rejects.toMatchObject({message:expect.stringContaining(expected),signupReason:"HTTP_"+status});
    await expect(checkSignupDuplicate({})).rejects.toMatchObject({message:expect.stringContaining(reference)});
    await expect(checkSignupDuplicate({})).rejects.not.toThrow("private backend detail");
  } finally { global.fetch = oldFetch; }
});

 test.each(["REQUEST_FAILED","INVALID_RESPONSE","MISSING_PERMIT","HTTP_503","NETWORK_REVIEW_PENDING"])("allows only a pending application after %s", reason => {
  expect(canDeferSignupVerification({code:"auth/duplicate-check-unavailable",signupReason:reason})).toBe(true);
});
 test.each(["HTTP_422","HTTP_429","REVIEW_REQUIRED"])("does not defer %s", reason => {
  expect(canDeferSignupVerification({code:"auth/duplicate-check-unavailable",signupReason:reason})).toBe(false);
});
