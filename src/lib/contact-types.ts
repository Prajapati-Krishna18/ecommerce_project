export type ContactStatus = "NEW" | "IN_PROGRESS" | "RESOLVED";

export type ContactInquiryDTO = {
  id: string;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  status: ContactStatus;
  adminNotes: string;
  resolvedAt: string;
  createdAt: string;
  updatedAt: string;
};
