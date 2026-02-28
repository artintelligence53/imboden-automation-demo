import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

export async function sendBookingConfirmationEmail(params: {
  name: string;
  email: string;
  bookingId: string;
  totalCHF: number;
}) {
  const { name, email, bookingId, totalCHF } = params;

  await resend.emails.send({
    from: "onboarding@resend.dev",
    to: email,
    subject: "Your booking is confirmed 🚴",
    html: `
      <h2>Booking Confirmed</h2>
      <p>Hi ${name},</p>
      <p>Your booking has been successfully confirmed.</p>
      <p><strong>Booking ID:</strong> ${bookingId}</p>
      <p><strong>Total:</strong> CHF ${totalCHF}</p>
      <p>We look forward to seeing you in Lauterbrunnen!</p>
    `,
  });
}