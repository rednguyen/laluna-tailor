import { Resend } from "resend";
import { formatUsd } from "./diningMenu";

type SendTailorBookingEmailArgs = {
  shopName: string;
  firstName: string;
  lastName: string;
  roomNumber: string;
  email: string;
  appointmentTime: string;
  comments?: string;
};

type SendComboBookingEmailArgs = {
  comboName: string;
  mainDish: string;
  spaTreatment: string;
  appetizer: string;
  dessert: string;
  secondo?: string;
  totalCost: number;
  firstName: string;
  lastName: string;
  roomNumber: string;
  email: string;
  phone?: string;
  appointmentTime: string;
  comments?: string;
};

function formatAppointmentTime(raw: string): string {
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return raw;
  return date.toLocaleString("en-US", {
    dateStyle: "full",
    timeStyle: "short",
  });
}

async function sendViaResend(args: { to: string; subject: string; html: string }) {
  const apiKey = process.env.RESEND_API_KEY;
  const fromEmail = process.env.FROM_EMAIL;
  const hotelEmail = process.env.HOTEL_EMAIL;

  if (!apiKey || !fromEmail) {
    throw new Error("Missing email configuration: RESEND_API_KEY and FROM_EMAIL must be set.");
  }

  const resend = new Resend(apiKey);

  const { error } = await resend.emails.send({
    from: fromEmail,
    to: args.to,
    cc: hotelEmail,
    subject: args.subject,
    html: args.html,
  });

  if (error) {
    throw new Error(`Failed to send email: ${error.message}`);
  }
}

function buildTailorBookingEmailHtml(args: SendTailorBookingEmailArgs): string {
  const appointment = formatAppointmentTime(args.appointmentTime);

  return `
    <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; color: #1f2937;">
      <h1 style="color: #0f4c81;">Laluna Hoi An Riverside Hotel &amp; Spa</h1>
      <p>Dear ${args.firstName} ${args.lastName},</p>
      <p>Thank you for booking an appointment with <strong>${args.shopName}</strong>! Here is a summary of your request:</p>
      <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
        <tbody>
          <tr><td style="padding: 4px 0; color: #6b7280;">Shop</td><td style="padding: 4px 0;">${args.shopName}</td></tr>
          <tr><td style="padding: 4px 0; color: #6b7280;">Room Number</td><td style="padding: 4px 0;">${args.roomNumber}</td></tr>
          <tr><td style="padding: 4px 0; color: #6b7280;">Appointment</td><td style="padding: 4px 0;">${appointment}</td></tr>
          <tr><td style="padding: 4px 0; color: #6b7280;">Comments</td><td style="padding: 4px 0;">${args.comments || "-"}</td></tr>
        </tbody>
      </table>
      <p style="margin-top: 24px;">Our team will follow up shortly to confirm your appointment.</p>
      <p>We hope you enjoy your stay!</p>
      <p style="color: #6b7280; font-size: 12px; margin-top: 32px;">Laluna Hoi An Riverside Hotel &amp; Spa</p>
    </div>
  `;
}

export async function sendTailorBookingEmail(args: SendTailorBookingEmailArgs) {
  await sendViaResend({
    to: args.email,
    subject: `Your Appointment Request at ${args.shopName}`,
    html: buildTailorBookingEmailHtml(args),
  });
}

type SendDesignRequestEmailsArgs = {
  /** One email per shop, each naming only that shop. */
  shopNames: string[];
  firstName: string;
  lastName: string;
  roomNumber: string;
  email: string;
  comments?: string;
  designLabel: string;
  designImageUrl: string;
  /** The model photo in the same colour ("See it worn"), shown beside the design if there is one. */
  designWornImageUrl?: string;
  /** Link back to the tailor page, to book a fitting later. */
  tailorPageUrl: string;
};

const pictureStyle = "display: block; margin: 0 auto; max-width: 100%; height: auto; border-radius: 6px;";

/** The design picture, with the "See it worn" photo beside it when there is one (a table, for email apps). */
function designPicturesHtml(args: SendDesignRequestEmailsArgs): string {
  const design = `<img src="${args.designImageUrl}" alt="${args.designLabel}" width="240" style="${pictureStyle}" />`;
  if (!args.designWornImageUrl) return design;
  const cell = (img: string, caption: string) => `
            <td width="50%" valign="top" style="padding: 0 6px; text-align: center;">
              ${img}
              <p style="margin: 6px 0 0; font-size: 12px; color: #6b7280;">${caption}</p>
            </td>`;
  return `
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse: collapse;">
          <tr>${cell(design, "Your colour")}${cell(
            `<img src="${args.designWornImageUrl}" alt="${args.designLabel}, worn" width="200" style="${pictureStyle}" />`,
            "Worn"
          )}
          </tr>
        </table>`;
}

function buildDesignRequestEmailHtml(args: SendDesignRequestEmailsArgs, shopName: string): string {
  return `
    <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; color: #1f2937;">
      <h1 style="color: #0f4c81;">Laluna Hoi An Riverside Hotel &amp; Spa</h1>
      <p>Dear ${args.firstName} ${args.lastName},</p>
      <p>Thank you for sending your design to <strong>${shopName}</strong>! Here is what they received:</p>
      <div style="background: #fdf8f0; border-radius: 8px; padding: 16px 20px; margin: 20px 0; text-align: center;">
        <p style="margin: 0 0 8px; font-size: 14px; color: #6b7280;">Your design</p>
        ${designPicturesHtml(args)}
        <p style="margin: 8px 0 0; font-weight: bold; color: #0f4c81;">${args.designLabel}</p>
      </div>
      <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
        <tbody>
          <tr><td style="padding: 4px 0; color: #6b7280;">Shop</td><td style="padding: 4px 0;">${shopName}</td></tr>
          <tr><td style="padding: 4px 0; color: #6b7280;">Room Number</td><td style="padding: 4px 0;">${args.roomNumber}</td></tr>
          <tr><td style="padding: 4px 0; color: #6b7280;">Comments</td><td style="padding: 4px 0;">${args.comments || "-"}</td></tr>
        </tbody>
      </table>
      <p style="margin-top: 24px;">The shop will take a look at your design. When you're ready, you can book a fitting from our <a href="${args.tailorPageUrl}" style="color: #0f4c81;">tailor page</a>.</p>
      <p>We hope you enjoy your stay!</p>
      <p style="color: #6b7280; font-size: 12px; margin-top: 32px;">Laluna Hoi An Riverside Hotel &amp; Spa</p>
    </div>
  `;
}

/**
 * One confirmation email per shop the design was sent to, in a single Resend batch: either
 * every email is accepted or none is, so a failure never leaves the guest with half of them.
 */
export async function sendDesignRequestEmails(args: SendDesignRequestEmailsArgs) {
  const apiKey = process.env.RESEND_API_KEY;
  const fromEmail = process.env.FROM_EMAIL;
  const hotelEmail = process.env.HOTEL_EMAIL;

  if (!apiKey || !fromEmail) {
    throw new Error("Missing email configuration: RESEND_API_KEY and FROM_EMAIL must be set.");
  }

  const { error } = await new Resend(apiKey).batch.send(
    args.shopNames.map((shopName) => ({
      from: fromEmail,
      to: args.email,
      cc: hotelEmail,
      subject: `Your Design Has Been Sent to ${shopName}`,
      html: buildDesignRequestEmailHtml(args, shopName),
    }))
  );

  if (error) {
    throw new Error(`Failed to send design emails: ${error.message}`);
  }
}

function buildComboBookingEmailHtml(args: SendComboBookingEmailArgs): string {
  const appointment = formatAppointmentTime(args.appointmentTime);

  return `
    <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; color: #1f2937;">
      <h1 style="color: #0f4c81;">Laluna Hoi An Riverside Hotel &amp; Spa</h1>
      <p>Dear ${args.firstName} ${args.lastName},</p>
      <p>Thank you for booking the <strong>${args.comboName}</strong> combo package! Here is a summary of your request:</p>
      <div style="background: #f3f4f6; border-radius: 8px; padding: 16px 20px; margin: 20px 0; text-align: center;">
        <p style="margin: 0; font-size: 14px; color: #6b7280;">Total Cost</p>
        <p style="margin: 4px 0 0; font-size: 24px; font-weight: bold; color: #0f4c81;">${formatUsd(args.totalCost)}</p>
      </div>
      <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
        <tbody>
          <tr><td style="padding: 4px 0; color: #6b7280;">Combo</td><td style="padding: 4px 0;">${args.comboName}</td></tr>
          <tr><td style="padding: 4px 0; color: #6b7280;">Appetizer &amp; Salad</td><td style="padding: 4px 0;">${args.appetizer}</td></tr>
          <tr><td style="padding: 4px 0; color: #6b7280;">Main Course</td><td style="padding: 4px 0;">${args.mainDish}</td></tr>
          <tr><td style="padding: 4px 0; color: #6b7280;">Dessert</td><td style="padding: 4px 0;">${args.dessert}</td></tr>
          <tr><td style="padding: 4px 0; color: #6b7280;">Secondo</td><td style="padding: 4px 0;">${args.secondo || "-"}</td></tr>
          <tr><td style="padding: 4px 0; color: #6b7280;">Spa Treatment</td><td style="padding: 4px 0;">${args.spaTreatment}</td></tr>
          <tr><td style="padding: 4px 0; color: #6b7280;">Room Number</td><td style="padding: 4px 0;">${args.roomNumber}</td></tr>
          <tr><td style="padding: 4px 0; color: #6b7280;">Appointment</td><td style="padding: 4px 0;">${appointment}</td></tr>
          <tr><td style="padding: 4px 0; color: #6b7280;">Phone</td><td style="padding: 4px 0;">${args.phone || "-"}</td></tr>
          <tr><td style="padding: 4px 0; color: #6b7280;">Comments</td><td style="padding: 4px 0;">${args.comments || "-"}</td></tr>
        </tbody>
      </table>
      <p style="margin-top: 24px;">Our team will follow up shortly to confirm your booking.</p>
      <p>We hope you enjoy your stay!</p>
      <p style="color: #6b7280; font-size: 12px; margin-top: 32px;">Laluna Hoi An Riverside Hotel &amp; Spa</p>
    </div>
  `;
}

export async function sendComboBookingEmail(args: SendComboBookingEmailArgs) {
  await sendViaResend({
    to: args.email,
    subject: `Your ${args.comboName} Booking Request`,
    html: buildComboBookingEmailHtml(args),
  });
}
