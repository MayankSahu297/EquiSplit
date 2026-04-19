import twilio from 'twilio';

// Use environment variables or dummy credentials for development
const accountSid = process.env.TWILIO_ACCOUNT_SID || 'AC_dummy_account_sid';
const authToken = process.env.TWILIO_AUTH_TOKEN || 'dummy_auth_token';
const twilioPhoneNumber = process.env.TWILIO_PHONE_NUMBER || 'whatsapp:+14155238886'; // Twilio sandbox number

const client = twilio(accountSid, authToken);

export const sendWhatsAppMessage = async (to: string, message: string) => {
  try {
    // If we are using dummy credentials, just log it.
    if (accountSid.includes('dummy')) {
      console.log('--- WhatsApp Notification (Mock) ---');
      console.log(`To: whatsapp:${to}`);
      console.log(`Message:\n${message}`);
      console.log('------------------------------------');
      return true;
    }

    await client.messages.create({
      body: message,
      from: twilioPhoneNumber,
      to: `whatsapp:${to}`,
    });
    console.log(`WhatsApp message sent to ${to}`);
    return true;
  } catch (error) {
    console.error('Failed to send WhatsApp message:', error);
    // Don't throw, just log so it doesn't break the main transaction
    return false;
  }
};
