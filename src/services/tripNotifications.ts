import { sendNotificationEmail } from "./emailService";

export interface TripEmailData {
  toEmail: string;
  toName?: string;
  tripName: string;
  destinationName: string;
  startDate: string;
  endDate: string;
}

export async function notifyTripCreated(data: TripEmailData): Promise<void> {
  try {
    await sendNotificationEmail({
      toEmail: data.toEmail,
      toName: data.toName,
      subject: `Trip created: ${data.tripName}`,
      message: `Your trip to ${data.destinationName} (${data.startDate} - ${data.endDate}) has been created.`,
    });
  } catch (error) {
    console.warn("Email notification failed:", error);
  }
}