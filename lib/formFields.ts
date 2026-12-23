import { z } from "zod";

// "appointment" renders the date + time-slot picker (components/AppointmentPicker.tsx).
export type FormFieldType = "text" | "email" | "tel" | "textarea" | "appointment";

export type FormFieldDef = {
  name: string;
  label: string;
  type: FormFieldType;
  required: boolean;
  placeholder?: string;
};

// Drives the rendered tailor booking form. Keep tailorBookingSchema below in sync when
// fields are added, removed, or renamed.
export const tailorBookingFormFields: FormFieldDef[] = [
  { name: "firstName", label: "First Name", type: "text", required: true },
  { name: "lastName", label: "Last Name", type: "text", required: true },
  { name: "roomNumber", label: "Room Number", type: "text", required: true },
  { name: "email", label: "Email Address", type: "email", required: true },
  {
    name: "appointmentTime",
    label: "Appointment Date & Time",
    type: "appointment",
    required: true,
  },
  {
    name: "comments",
    label: "Comments",
    type: "textarea",
    required: false,
    placeholder: "Anything you'd like the shop to know?",
  },
];

export const tailorBookingSchema = z.object({
  firstName: z.string().min(1, "First Name is required"),
  lastName: z.string().min(1, "Last Name is required"),
  roomNumber: z.string().min(1, "Room Number is required"),
  email: z.string().email("Email Address must be a valid email"),
  appointmentTime: z.string().min(1, "Appointment Date & Time is required"),
  comments: z.string().optional().or(z.literal("")),
  shopId: z.string().min(1, "Shop is required"),
  shopName: z.string().min(1, "Shop is required"),
});

export type TailorBookingValues = z.infer<typeof tailorBookingSchema>;

// The Design Studio's "Send this design to a tailor" form: the same guest fields without an
// appointment (the design is only a reference for the shops to look at), sent to one or more shops.
export const designRequestFormFields = tailorBookingFormFields.filter(
  (field) => field.type !== "appointment"
);

export const designRequestSchema = z.object({
  firstName: z.string().min(1, "First Name is required"),
  lastName: z.string().min(1, "Last Name is required"),
  roomNumber: z.string().min(1, "Room Number is required"),
  email: z.string().email("Email Address must be a valid email"),
  comments: z.string().optional().or(z.literal("")),
  // Checked against lib/shops.ts by the API route; one email and one Zalo queue row per shop.
  shopIds: z.array(z.string().min(1)).min(1, "Please choose at least one tailor shop").max(20),
  // Checked against lib/designStudio.ts by the API route.
  design: z.object({ garment: z.string(), style: z.string(), color: z.string() }),
});

export type DesignRequestValues = z.infer<typeof designRequestSchema>;
