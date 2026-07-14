import { sendSMS } from '../config/smsService.js';
import dotenv from 'dotenv';
dotenv.config();

/**
 * MANUAL TEST SCRIPT FOR SMS
 * Usage: node sendSMS.js
 */

const testSMS = async () => {
    // You can change this to your verified phone number to test
    const testPhoneNumber = '+923167822899'; // Standard international format
    const testMessage = 'Hello! Your Twilio SMS integration is now working perfectly for DocLink.';

    console.log('🚀 Starting Twilio SMS Test...');
    console.log(`📱 Sending to: ${testPhoneNumber}`);

    const result = await sendSMS(testPhoneNumber, testMessage);

    if (result.success) {
        console.log('✅ SUCCESS! SMS sent.');
        console.log(`🆔 Message SID: ${result.messageId}`);
    } else {
        console.log('❌ FAILED to send SMS.');
        console.log(`🛑 Error: ${result.error}`);
        console.log('\n💡 Tip: Verify that:');
        console.log('1. Your Twilio credentials in .env are correct.');
        console.log('2. The recipient number is verified in your Twilio Console (if using a trial account).');
        console.log('3. Your Twilio number has SMS capabilities for the destination country.');
    }
};

testSMS();
