import nodemailer from 'nodemailer';
import dotenv from 'dotenv';

dotenv.config();

// Create transporter
let transporter = null;

if (process.env.EMAIL_PASSWORD) {
  transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: 'majidalitangri7@gmail.com',
      pass: process.env.EMAIL_PASSWORD
    }
  });
} else {
  console.warn('⚠️  EMAIL_PASSWORD not set in .env file. Email notifications will be disabled.');
}

// Send approval email to doctor
export const sendApprovalEmail = async (doctorEmail, doctorName) => {
  if (!transporter) {
    console.warn('Email service not configured. Skipping approval email.');
    return { success: false, error: 'Email service not configured' };
  }
  
  try {
    const mailOptions = {
      from: 'majidalitangri7@gmail.com',
      to: doctorEmail,
      subject: 'Doctor Registration Approved - DocLink',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #38b6ff;">Congratulations, ${doctorName}!</h2>
          <p>Your doctor registration has been <strong style="color: #7ed957;">approved</strong> by the admin.</p>
          <p>You can now login to your account and start accepting appointments.</p>
          <p style="margin-top: 30px;">
            <a href="${process.env.FRONTEND_URL || 'http://localhost:5173'}/doctor/login" 
               style="background-color: #38b6ff; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; display: inline-block;">
              Login Now
            </a>
          </p>
          <p style="margin-top: 20px; color: #666; font-size: 14px;">
            If you have any questions, please contact our support team.
          </p>
        </div>
      `
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('Approval email sent:', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('Error sending approval email:', error);
    return { success: false, error: error.message };
  }
};

// Send rejection email to doctor
export const sendRejectionEmail = async (doctorEmail, doctorName, rejectionReason) => {
  if (!transporter) {
    console.warn('Email service not configured. Skipping rejection email.');
    return { success: false, error: 'Email service not configured' };
  }
  
  try {
    const mailOptions = {
      from: 'majidalitangri7@gmail.com',
      to: doctorEmail,
      subject: 'Doctor Registration Status - DocLink',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #dc2626;">Registration Update</h2>
          <p>Dear ${doctorName},</p>
          <p>We regret to inform you that your doctor registration has been <strong style="color: #dc2626;">rejected</strong>.</p>
          ${rejectionReason ? `<p><strong>Reason:</strong> ${rejectionReason}</p>` : ''}
          <p>If you believe this is an error or would like to resubmit your application, please contact our support team.</p>
          <p style="margin-top: 30px; color: #666; font-size: 14px;">
            Thank you for your interest in DocLink.
          </p>
        </div>
      `
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('Rejection email sent:', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('Error sending rejection email:', error);
    return { success: false, error: error.message };
  }
};

export default transporter;

