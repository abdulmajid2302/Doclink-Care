import twilio from 'twilio';
import dotenv from 'dotenv';

dotenv.config();

const accountSid = process.env.TWILIO_ACCOUNT_SID;
const authToken = process.env.TWILIO_AUTH_TOKEN;
const fromPhoneNumber = process.env.TWILIO_PHONE_NUMBER;

let client = null;

if (accountSid && authToken) {
    client = twilio(accountSid, authToken);
} else {
    console.warn('⚠️ TWILIO credentials not set in .env file. SMS notifications will be disabled.');
}

/**
 * Sends an SMS message to a specified phone number.
 * @param {string} toPhoneNumber - The recipient's phone number.
 * @param {string} message - The content of the SMS.
 * @returns {Promise<object>} - An object with success and messageId or error.
 */
export const sendSMS = async (toPhoneNumber, message) => {
    if (!client) {
        console.warn('SMS service not configured. Skipping SMS.');
        return { success: false, error: 'SMS service not configured' };
    }

    try {
        // Ensure phone number starts with + and follows international format
        // This is a simple fix for common Pakistani inputs (0300... -> +92300...)
        let formattedTo = toPhoneNumber.trim();
        if (formattedTo.startsWith('0')) {
            formattedTo = '+92' + formattedTo.substring(1);
        } else if (!formattedTo.startsWith('+')) {
            formattedTo = '+' + formattedTo;
        }

        const msg = await client.messages.create({
            body: message,
            from: fromPhoneNumber,
            to: formattedTo
        });

        console.log(`[SMS-SERVICE] SMS sent successfully to ${formattedTo}: ${msg.sid}`);
        return { success: true, messageId: msg.sid };
    } catch (error) {
        console.error('Error sending SMS:', error);
        return { success: false, error: error.message };
    }
};

/**
 * Send OTP via SMS
 */
export const sendOTPSMS = async (toPhoneNumber, name, otp) => {
    const message = `Hello ${name}, your security verification code for DocLink is: ${otp}. This code is valid for 10 minutes.`;
    return await sendSMS(toPhoneNumber, message);
};

/**
 * Send Appointment Confirmation via SMS
 */
export const sendAppointmentConfirmationSMS = async (toPhoneNumber, name, doctorName, date, time) => {
    const message = `Hello ${name}, your appointment with Dr. ${doctorName} has been confirmed for ${date} at ${time}. Thank you for choosing DocLink.`;
    return await sendSMS(toPhoneNumber, message);
};

export default client;
