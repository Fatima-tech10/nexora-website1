import { z } from "zod";

export const inquirySchema = z.object({
  division: z.enum(["agriculture", "resources", "business", "other"]),
  subject: z.string().trim().min(3).max(120),
  message: z.string().trim().min(10).max(5000),
});

export const serviceRequestSchema = z.object({
  division: z.enum(["agriculture", "resources", "business", "other"]),
  subject: z.string().trim().min(3).max(120),
  details: z.string().trim().min(10).max(5000),
});

export const profileSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
});

export const contactSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().toLowerCase().email().max(254),
  interest: z.enum(["Agriculture", "Resources and energy", "Business intelligence", "Other"]),
  message: z.string().trim().min(10).max(5000),
  company: z.string().max(160).optional().default(""),
  botField: z.string().max(160).optional().default(""),
});

export const chatSchema = z.object({
  messages: z.array(z.object({
    role: z.enum(["user", "assistant"]),
    content: z.string().trim().min(1).max(1500),
  })).min(1).max(10),
  saveConversation: z.boolean().optional().default(false),
  conversationId: z.uuid().optional(),
}).refine((value) => value.messages.at(-1)?.role === "user", {
  message: "The final message must be from the visitor.",
  path: ["messages"],
});

export const inquiryStatusSchema = z.enum([
  "new", "under_review", "in_progress", "responded", "closed",
]);
