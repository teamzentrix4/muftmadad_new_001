const nodemailer = require('nodemailer');

const getTransporter = () => {
    const host = process.env.SMTP_HOST || 'smtp.gmail.com';
    const port = parseInt(process.env.SMTP_PORT || '587', 10);
    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS;

    if (!user || !pass) {
        return null;
    }

    return nodemailer.createTransport({
        host,
        port,
        secure: process.env.SMTP_SECURE === 'true' || port === 465,
        auth: { user, pass },
        tls: { rejectUnauthorized: false },
    });
};

const getSenderEmail = () => {
    return process.env.SMTP_SENDER_EMAIL || 'muftmadad19@gmail.com';
};

/**
 * Send credentials email to admin and account holder
 */
const sendCredentialEmail = async ({ type, recipientEmail, adminEmail, details }) => {
    const primaryAdmin = adminEmail || process.env.ADMIN_NOTIFICATION_EMAIL || 'team.zentrixinfotech@gmail.com';
    const portalUrl = details.loginUrl || process.env.FRONTEND_URL?.split(',')[0] || 'http://localhost:3000';
    const loginLink = `${portalUrl.replace(/\/+$/, '')}/login`;

    const isHospital = type === 'hospital';
    const isDoctor = type === 'doctor';
    const isCollector = type === 'collector';
    const title = isHospital
        ? 'New Hospital Account Registered'
        : isDoctor
            ? 'New Doctor Account Registered'
            : 'New Sample Collector Account Registered';
    const badgeColor = isHospital ? '#2563eb' : isDoctor ? '#059669' : '#d97706';
    const entityLabel = isHospital ? 'Hospital' : isDoctor ? 'Doctor' : 'Sample Collector';

    const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="utf-8">
        <style>
            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f3f4f6; margin: 0; padding: 20px; }
            .container { max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 15px rgba(0,0,0,0.08); }
            .header { background: linear-gradient(135deg, #1e293b, #0f172a); padding: 30px 24px; color: #ffffff; text-align: center; }
            .header h1 { margin: 0; font-size: 22px; font-weight: 700; letter-spacing: 0.5px; }
            .badge { display: inline-block; padding: 5px 14px; border-radius: 20px; font-size: 12px; font-weight: 600; text-transform: uppercase; background-color: ${badgeColor}; color: #ffffff; margin-top: 10px; }
            .content { padding: 30px 24px; color: #334155; }
            .cred-box { background: #f8fafc; border: 2px dashed #cbd5e1; border-radius: 8px; padding: 20px; margin: 20px 0; }
            .btn { display: block; width: fit-content; margin: 25px auto 0; padding: 12px 30px; background: ${badgeColor}; color: #ffffff !important; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px; text-align: center; }
            .footer { background: #f8fafc; padding: 16px 24px; text-align: center; font-size: 12px; color: #94a3b8; border-top: 1px solid #e2e8f0; }
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <h1>MuftMadad Health Network</h1>
                <div class="badge">${title}</div>
            </div>
            <div class="content">
                <p style="font-size: 15px; line-height: 1.6; margin-top: 0;">
                    Hello Admin,<br><br>
                    A new <strong>${entityLabel}</strong> profile has been registered on the MuftMadad Portal. Login credentials have been generated:
                </p>

                <div class="cred-box">
                    <table style="width: 100%; border-collapse: collapse;">
                        <tr>
                            <td style="padding: 6px 0; color: #64748b; font-weight: 600; font-size: 14px;">Name:</td>
                            <td style="padding: 6px 0; color: #0f172a; font-weight: 700; font-size: 14px; text-align: right;">${details.name || '-'}</td>
                        </tr>
                        <tr>
                            <td style="padding: 6px 0; color: #64748b; font-weight: 600; font-size: 14px;">Email (Login ID):</td>
                            <td style="padding: 6px 0; color: #0f172a; font-weight: 700; font-family: monospace; font-size: 14px; text-align: right;">${details.email || '-'}</td>
                        </tr>
                        <tr>
                            <td style="padding: 6px 0; color: #64748b; font-weight: 600; font-size: 14px;">Phone:</td>
                            <td style="padding: 6px 0; color: #0f172a; font-weight: 700; font-size: 14px; text-align: right;">${details.phone || '-'}</td>
                        </tr>
                        <tr>
                            <td style="padding: 6px 0; color: #64748b; font-weight: 600; font-size: 14px;">Generated Password:</td>
                            <td style="padding: 6px 0; color: #dc2626; font-weight: 800; font-family: monospace; font-size: 16px; text-align: right; letter-spacing: 1px;">${details.password || '-'}</td>
                        </tr>
                        ${details.aadhar_number ? `
                        <tr>
                            <td style="padding: 6px 0; color: #64748b; font-weight: 600; font-size: 14px;">Aadhar Card:</td>
                            <td style="padding: 6px 0; color: #0f172a; font-size: 14px; font-family: monospace; text-align: right;">${details.aadhar_number}</td>
                        </tr>` : ''}
                        ${details.dob ? `
                        <tr>
                            <td style="padding: 6px 0; color: #64748b; font-weight: 600; font-size: 14px;">DOB / Age:</td>
                            <td style="padding: 6px 0; color: #0f172a; font-size: 14px; text-align: right;">${details.dob}${details.age ? ` (${details.age} yrs)` : ''}</td>
                        </tr>` : ''}
                        ${details.area_name ? `
                        <tr>
                            <td style="padding: 6px 0; color: #64748b; font-weight: 600; font-size: 14px;">Assigned Area:</td>
                            <td style="padding: 6px 0; color: #0f172a; font-size: 14px; text-align: right;">${details.area_name}</td>
                        </tr>` : ''}
                        ${details.city ? `
                        <tr>
                            <td style="padding: 6px 0; color: #64748b; font-weight: 600; font-size: 14px;">City / Location:</td>
                            <td style="padding: 6px 0; color: #0f172a; font-size: 14px; text-align: right;">${details.city}</td>
                        </tr>` : ''}
                        ${details.specialities ? `
                        <tr>
                            <td style="padding: 6px 0; color: #64748b; font-weight: 600; font-size: 14px;">Specialities:</td>
                            <td style="padding: 6px 0; color: #0f172a; font-size: 14px; text-align: right;">${Array.isArray(details.specialities) ? details.specialities.join(', ') : details.specialities}</td>
                        </tr>` : ''}
                    </table>
                </div>

                <p style="font-size: 13px; color: #64748b; line-height: 1.5;">
                    The user can now use their email/phone and password to log in at the Healthcare Portal:
                </p>

                <a href="${loginLink}" class="btn" target="_blank">Go to Login Portal</a>
            </div>
            <div class="footer">
                © ${new Date().getFullYear()} MuftMadad Health Network. All rights reserved.<br>
                Automated System Notification • Please do not reply directly to this email.
            </div>
        </div>
    </body>
    </html>
    `;

    const transporter = getTransporter();

    if (!transporter) {
        console.log(`\n=============================================================`);
        console.log(`[CREDENTIAL MAILER - NO SMTP CONFIGURED]`);
        console.log(`Type:       ${type.toUpperCase()}`);
        console.log(`Admin Mail: ${primaryAdmin}`);
        console.log(`User Mail:  ${recipientEmail || details.email}`);
        console.log(`Name:       ${details.name}`);
        console.log(`Password:   ${details.password}`);
        console.log(`Login URL:  ${loginLink}`);
        console.log(`(To dispatch real emails, configure SMTP_USER & SMTP_PASS in backend/.env)`);
        console.log(`=============================================================\n`);
        return { success: true, delivered: false, reason: 'smtp_not_configured' };
    }

    const recipients = [primaryAdmin];
    if (recipientEmail && recipientEmail.includes('@') && !recipients.includes(recipientEmail)) {
        recipients.push(recipientEmail);
    }

    try {
        const mailOptions = {
            from: process.env.SMTP_FROM || `"MuftMadad Network" <${getSenderEmail()}>`,
            to: recipients.join(', '),
            subject: `[MuftMadad] ${title} - Credentials for ${details.name}`,
            html: htmlContent,
        };

        const info = await transporter.sendMail(mailOptions);
        console.log(`[CREDENTIAL MAILER] Email sent successfully: ${info.messageId} to ${recipients.join(', ')}`);
        return { success: true, delivered: true, messageId: info.messageId };
    } catch (err) {
        console.error('[CREDENTIAL MAILER ERROR]', err.message);
        return { success: false, delivered: false, error: err.message };
    }
};

/**
 * Send password reset alert to Admin and account holder
 */
const sendPasswordResetAlertEmail = async ({ staffDetails, newPassword, adminEmail }) => {
    const primaryAdmin = adminEmail || process.env.ADMIN_NOTIFICATION_EMAIL || 'team.zentrixinfotech@gmail.com';
    const portalUrl = process.env.FRONTEND_URL?.split(',')[0] || 'http://localhost:3000';
    const dashboardLink = `${portalUrl.replace(/\/+$/, '')}/dashboard?page=staff-alerts`;

    const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="utf-8">
        <style>
            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f1f5f9; margin: 0; padding: 20px; }
            .container { max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 15px rgba(0,0,0,0.08); }
            .header { background: linear-gradient(135deg, #7c3aed, #4f46e5); padding: 26px 24px; color: #ffffff; text-align: center; }
            .header h1 { margin: 0; font-size: 20px; font-weight: 700; letter-spacing: 0.5px; }
            .badge { display: inline-block; padding: 4px 12px; border-radius: 16px; font-size: 11px; font-weight: 700; text-transform: uppercase; background-color: #f59e0b; color: #1e1b4b; margin-top: 8px; }
            .content { padding: 24px; color: #334155; }
            .cred-box { background: #f8fafc; border: 2px dashed #cbd5e1; border-radius: 10px; padding: 18px; margin: 20px 0; }
            .btn { display: block; width: fit-content; margin: 20px auto 0; padding: 12px 28px; background: #4f46e5; color: #ffffff !important; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 13px; text-align: center; }
            .footer { background: #f8fafc; padding: 14px 24px; text-align: center; font-size: 11px; color: #94a3b8; border-top: 1px solid #e2e8f0; }
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <h1>MuftMadad Security Alert</h1>
                <div class="badge">Password Reset / Changed</div>
            </div>
            <div class="content">
                <p style="font-size: 14px; line-height: 1.6; margin-top: 0;">
                    Hello Admin,<br><br>
                    A staff member has successfully changed / reset their password on the MuftMadad Portal. Here are the updated details:
                </p>

                <div class="cred-box">
                    <table style="width: 100%; border-collapse: collapse;">
                        <tr>
                            <td style="padding: 6px 0; color: #64748b; font-weight: 600; font-size: 13px;">Staff Name:</td>
                            <td style="padding: 6px 0; color: #0f172a; font-weight: 700; font-size: 14px; text-align: right;">${staffDetails.name || '-'}</td>
                        </tr>
                        <tr>
                            <td style="padding: 6px 0; color: #64748b; font-weight: 600; font-size: 13px;">Post / Role:</td>
                            <td style="padding: 6px 0; color: #059669; font-weight: 700; font-size: 13px; text-align: right;">${staffDetails.post || staffDetails.role || '-'}</td>
                        </tr>
                        <tr>
                            <td style="padding: 6px 0; color: #64748b; font-weight: 600; font-size: 13px;">Mobile Number:</td>
                            <td style="padding: 6px 0; color: #0f172a; font-weight: 700; font-size: 13px; text-align: right;">${staffDetails.phone || '-'}</td>
                        </tr>
                        ${staffDetails.email ? `
                        <tr>
                            <td style="padding: 6px 0; color: #64748b; font-weight: 600; font-size: 13px;">Email:</td>
                            <td style="padding: 6px 0; color: #0f172a; font-size: 13px; text-align: right;">${staffDetails.email}</td>
                        </tr>` : ''}
                        <tr>
                            <td style="padding: 6px 0; color: #64748b; font-weight: 600; font-size: 13px;">Facility / Dept:</td>
                            <td style="padding: 6px 0; color: #0f172a; font-size: 13px; text-align: right;">${staffDetails.facility_name || staffDetails.department || 'MuftMadad Network'}</td>
                        </tr>
                        <tr>
                            <td style="padding: 6px 0; color: #64748b; font-weight: 600; font-size: 13px;">Updated Password:</td>
                            <td style="padding: 6px 0; color: #dc2626; font-weight: 800; font-family: monospace; font-size: 15px; text-align: right; letter-spacing: 1px;">${newPassword || '-'}</td>
                        </tr>
                        <tr>
                            <td style="padding: 6px 0; color: #64748b; font-weight: 600; font-size: 13px;">Timestamp:</td>
                            <td style="padding: 6px 0; color: #475569; font-size: 12px; text-align: right;">${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}</td>
                        </tr>
                    </table>
                </div>

                <a href="${dashboardLink}" class="btn" target="_blank">View in Admin Dashboard</a>
            </div>
            <div class="footer">
                © ${new Date().getFullYear()} MuftMadad Health Network. All rights reserved.<br>
                Automated System Notification • Please do not reply directly to this email.
            </div>
        </div>
    </body>
    </html>
    `;

    const transporter = getTransporter();

    if (!transporter) {
        console.log(`\n=============================================================`);
        console.log(`[PASSWORD RESET ALERT - NO SMTP CONFIGURED]`);
        console.log(`Admin Mail:   ${primaryAdmin}`);
        console.log(`Staff Name:   ${staffDetails.name}`);
        console.log(`Staff Post:   ${staffDetails.post || '-'}`);
        console.log(`Staff Phone:  ${staffDetails.phone}`);
        console.log(`New Password: ${newPassword}`);
        console.log(`Time:         ${new Date().toISOString()}`);
        console.log(`=============================================================\n`);
        return { success: true, delivered: false, reason: 'smtp_not_configured' };
    }

    try {
        const recipients = [primaryAdmin];
        if (staffDetails.email && staffDetails.email.includes('@') && !recipients.includes(staffDetails.email)) {
            recipients.push(staffDetails.email);
        }

        const mailOptions = {
            from: process.env.SMTP_FROM || `"MuftMadad Security" <${getSenderEmail()}>`,
            to: recipients.join(', '),
            subject: `[MuftMadad Alert] Password Changed for ${staffDetails.name} (${staffDetails.post || 'Staff'})`,
            html: htmlContent,
        };

        const info = await transporter.sendMail(mailOptions);
        console.log(`[PASSWORD RESET ALERT] Email sent: ${info.messageId} to ${recipients.join(', ')}`);
        return { success: true, delivered: true, messageId: info.messageId };
    } catch (err) {
        console.error('[PASSWORD RESET ALERT ERROR]', err.message);
        return { success: false, delivered: false, error: err.message };
    }
};

/**
 * Send password reset OTP verification code to the person requesting the reset
 * Optimized for Gmail Inbox delivery (RFC-compliant multipart/alternative, inline styles, preheader)
 */
const sendPasswordResetOtpEmail = async ({ recipientEmail, name, otpCode }) => {
    const textContent = `Hello ${name || 'User'},

Your verification code is: ${otpCode}

Use this one-time code within 10 minutes to reset your MuftMadad account password.
If you did not make this request, you can safely ignore this email. Your account remains protected.

Best regards,
MuftMadad Healthcare Network
Website: https://www.muftmadad.com
Support: ${process.env.SMTP_USER || 'support@muftmadad.com'}`;

    const htmlContent = `
    <!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd">
    <html xmlns="http://www.w3.org/1999/xhtml">
    <head>
        <meta http-equiv="Content-Type" content="text/html; charset=UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
        <title>MuftMadad Verification Code</title>
    </head>
    <body style="margin: 0; padding: 0; background-color: #f1f5f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
        <!-- Hidden Preheader Snippet for Gmail inbox preview -->
        <div style="display: none; font-size: 1px; color: #ffffff; line-height: 1px; max-height: 0px; max-width: 0px; opacity: 0; overflow: hidden; mso-hide: all;">
            Your MuftMadad verification code is ${otpCode}. Valid for 10 minutes.
        </div>

        <table border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #f1f5f9; padding: 30px 10px;">
            <tr>
                <td align="center">
                    <table border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 560px; background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.06); border: 1px solid #e2e8f0;">
                        <!-- Header Banner -->
                        <tr>
                            <td align="center" style="background: linear-gradient(135deg, #1e3a8a 0%, #1e293b 100%); padding: 32px 24px; color: #ffffff;">
                                <h1 style="margin: 0; font-size: 24px; font-weight: 800; letter-spacing: 0.5px; color: #ffffff;">MuftMadad</h1>
                                <p style="margin: 6px 0 0; font-size: 13px; color: #93c5fd; letter-spacing: 0.5px;">HEALTHCARE &amp; DIAGNOSTICS NETWORK</p>
                            </td>
                        </tr>

                        <!-- Body Content -->
                        <tr>
                            <td style="padding: 36px 32px 28px; color: #334155;">
                                <p style="margin: 0 0 16px; font-size: 16px; line-height: 1.5; color: #0f172a; font-weight: 600;">
                                    Hello ${name || 'User'},
                                </p>
                                <p style="margin: 0 0 24px; font-size: 14px; line-height: 1.6; color: #475569;">
                                    We received a request to verify your identity and reset your account password. Please use the following 6-digit verification code:
                                </p>

                                <!-- OTP Card -->
                                <table border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #f8fafc; border: 2px dashed #93c5fd; border-radius: 12px; margin-bottom: 24px;">
                                    <tr>
                                        <td align="center" style="padding: 24px 16px;">
                                            <div style="font-size: 11px; text-transform: uppercase; font-weight: 700; color: #64748b; letter-spacing: 1.5px; margin-bottom: 8px;">
                                                Verification Code
                                            </div>
                                            <div style="font-size: 38px; font-weight: 900; letter-spacing: 10px; color: #1e40af; font-family: 'Courier New', Courier, monospace; line-height: 1; padding: 6px 0;">
                                                ${otpCode}
                                            </div>
                                            <div style="font-size: 12px; color: #b91c1c; font-weight: 600; margin-top: 10px;">
                                                ⏱️ Code expires in 10 minutes
                                            </div>
                                        </td>
                                    </tr>
                                </table>

                                <p style="margin: 0 0 16px; font-size: 13px; line-height: 1.6; color: #64748b;">
                                    <strong>Didn&apos;t request this?</strong> If you did not initiate a password reset, you can safely ignore this email. Your current password remains completely secure.
                                </p>
                            </td>
                        </tr>

                        <!-- Footer -->
                        <tr>
                            <td align="center" style="background-color: #f8fafc; padding: 22px 24px; border-top: 1px solid #f1f5f9; font-size: 12px; color: #94a3b8; line-height: 1.6;">
                                &copy; ${new Date().getFullYear()} MuftMadad Health Network. All rights reserved.<br/>
                                This is an automated security verification message dispatched from your registered portal.
                            </td>
                        </tr>
                    </table>
                </td>
            </tr>
        </table>
    </body>
    </html>
    `;

    const transporter = getTransporter();

    if (!transporter) {
        console.log(`\n=============================================================`);
        console.log(`[PASSWORD RESET OTP EMAIL - NO SMTP CONFIGURED]`);
        console.log(`Recipient: ${recipientEmail}`);
        console.log(`Name:      ${name || 'User'}`);
        console.log(`OTP Code:  ${otpCode}`);
        console.log(`Expires:   10 minutes`);
        console.log(`(To dispatch real emails, configure SMTP_USER & SMTP_PASS in backend/.env)`);
        console.log(`=============================================================\n`);
        return { success: true, delivered: false, reason: 'smtp_not_configured' };
    }

    try {
        const senderAddress = getSenderEmail();
        const mailOptions = {
            from: `"MuftMadad Security" <${senderAddress}>`,
            replyTo: senderAddress,
            to: recipientEmail,
            subject: `Your MuftMadad verification code: ${otpCode}`,
            text: textContent,
            html: htmlContent,
            priority: 'high',
            headers: {
                'X-Priority': '1',
                'X-MSMail-Priority': 'High',
                'Importance': 'high',
                'Auto-Submitted': 'auto-generated',
                'X-Auto-Response-Suppress': 'OOF, AutoReply',
            },
        };

        const info = await transporter.sendMail(mailOptions);
        console.log(`[PASSWORD RESET OTP EMAIL] Sent successfully to ${recipientEmail}: ${info.messageId}`);
        return { success: true, delivered: true, messageId: info.messageId };
    } catch (err) {
        console.error('[PASSWORD RESET OTP EMAIL ERROR]', err.message);
        return { success: false, delivered: false, error: err.message };
    }
};

module.exports = {
    sendCredentialEmail,
    sendPasswordResetAlertEmail,
    sendPasswordResetOtpEmail,
};
