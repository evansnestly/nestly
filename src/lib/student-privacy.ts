export interface ContactDetails {
  email?: string | null;
  phone?: string | null;
}

export function sharedContactDetails(
  contact: ContactDetails,
  shareEmail: boolean,
  sharePhone: boolean,
): ContactDetails {
  return {
    ...(shareEmail && contact.email ? { email: contact.email } : {}),
    ...(sharePhone && contact.phone ? { phone: contact.phone } : {}),
  };
}
