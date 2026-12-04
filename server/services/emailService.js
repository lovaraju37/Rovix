const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_FROM,
    pass: process.env.EMAIL_APP_PASSWORD
  }
});

/**
 * Send the OTP verification email.
 * @param {string} to      - Recipient email address
 * @param {string} otp     - 6-digit OTP code
 */
exports.sendOtpEmail = async (to, otp) => {
  const mailOptions = {
    from: `"Rovix" <${process.env.EMAIL_FROM}>`,
    to,
    subject: 'Your Rovix verification code',
    html: `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      </head>
      <body style="margin:0;padding:0;background-color:#0B0E11;font-family:system-ui,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
        <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#0B0E11;padding:40px 16px;">
          <tr>
            <td align="center">
              <table width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;">

                <!-- Logo / brand -->
                <tr>
                  <td align="center" style="padding-bottom:32px;">
                    <span style="font-size:28px;font-weight:800;color:#CDD9E5;letter-spacing:0.08em;">ROVIX</span>
                  </td>
                </tr>

                <!-- Card -->
                <tr>
                  <td style="background-color:#15191C;border:1px solid #2D333B;border-radius:20px;padding:40px 36px;">

                    <p style="margin:0 0 8px 0;font-size:22px;font-weight:700;color:#CDD9E5;">Verify your email</p>
                    <p style="margin:0 0 32px 0;font-size:15px;color:#ADBAC7;line-height:1.6;">
                      Use the code below to complete your Rovix registration.
                      It expires in <strong style="color:#CDD9E5;">10 minutes</strong>.
                    </p>

                    <!-- OTP box -->
                    <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:32px;">
                      <tr>
                        <td align="center" style="background-color:#0B0E11;border:1px solid #2D333B;border-radius:12px;padding:24px;">
                          <span style="font-size:40px;font-weight:800;letter-spacing:0.25em;color:#539BF5;">${otp}</span>
                        </td>
                      </tr>
                    </table>

                    <p style="margin:0;font-size:13px;color:#ADBAC7;line-height:1.6;">
                      If you didn't request this code, you can safely ignore this email.
                      Someone may have entered your address by mistake.
                    </p>

                  </td>
                </tr>

                <!-- Footer -->
                <tr>
                  <td align="center" style="padding-top:24px;">
                    <p style="margin:0;font-size:12px;color:#ADBAC7;opacity:0.4;">&copy; ${new Date().getFullYear()} Rovix. All rights reserved.</p>
                  </td>
                </tr>

              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `
  };

  await transporter.sendMail(mailOptions);
};
