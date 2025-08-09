// Email Service for LUXE Contact Form and Notifications
const nodemailer = require('nodemailer');

class EmailService {
    constructor() {
        this.transporter = null;
        this.isConfigured = false;
        this.init();
    }

    async init() {
        try {
            // Check if email configuration is available
            if (!process.env.EMAIL_HOST || !process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
                console.log('⚠️  Email service: Configuration missing, running in test mode');
                this.setupTestAccount();
                return;
            }

            // Create transporter with user configuration
            this.transporter = nodemailer.createTransport({
                host: process.env.EMAIL_HOST,
                port: parseInt(process.env.EMAIL_PORT) || 587,
                secure: false, // true for 465, false for other ports
                auth: {
                    user: process.env.EMAIL_USER,
                    pass: process.env.EMAIL_PASS,
                },
                tls: {
                    rejectUnauthorized: false
                }
            });

            // Verify connection
            await this.transporter.verify();
            console.log('✅ Email service: Connected successfully');
            this.isConfigured = true;

        } catch (error) {
            console.log('⚠️  Email service: Failed to connect, setting up test account');
            // console.log('Error:', error.message); // Suppressed for cleaner logs
            await this.setupTestAccount();
        }
    }

    async setupTestAccount() {
        try {
            // Create a test account for development
            const testAccount = await nodemailer.createTestAccount();
            
            this.transporter = nodemailer.createTransport({
                host: 'smtp.ethereal.email',
                port: 587,
                secure: false,
                auth: {
                    user: testAccount.user,
                    pass: testAccount.pass,
                },
            });

            console.log('📧 Email service: Using test account (Ethereal Email)');
            // console.log(`🔗 Test email web interface: https://ethereal.email`);
            // console.log(`📝 Test credentials: ${testAccount.user} / ${testAccount.pass}`);
            this.isConfigured = true;

        } catch (error) {
            console.log('⚠️  Email service: Test account setup failed, emails will be disabled');
            this.isConfigured = false;
        }
    }

    // Send contact notification to admin
    async sendContactNotification(contactData) {
        if (!this.isConfigured) {
            console.log('📧 Email service not configured, skipping notification');
            return { success: false, message: 'Email service not configured' };
        }

        try {
            const { name, email, subject, message } = contactData;
            
            const mailOptions = {
                from: process.env.EMAIL_FROM || 'LUXE Support <noreply@luxe.com>',
                to: process.env.ADMIN_EMAIL || 'admin@luxe.com',
                subject: `🆕 New Contact Message: ${subject}`,
                html: this.generateAdminNotificationTemplate({
                    name,
                    email,
                    subject,
                    message,
                    timestamp: new Date().toLocaleString()
                })
            };

            const info = await this.transporter.sendMail(mailOptions);
            
            console.log('✅ Admin notification sent:', info.messageId);
            
            if (info.preview) {
                console.log('🔗 Preview URL:', nodemailer.getTestMessageUrl(info));
            }

            return { 
                success: true, 
                messageId: info.messageId,
                previewUrl: info.preview ? nodemailer.getTestMessageUrl(info) : null
            };

        } catch (error) {
            console.error('❌ Failed to send admin notification:', error);
            return { success: false, message: error.message };
        }
    }

    // Send confirmation email to customer
    async sendContactConfirmation(contactData) {
        if (!this.isConfigured) {
            console.log('📧 Email service not configured, skipping confirmation');
            return { success: false, message: 'Email service not configured' };
        }

        try {
            const { name, email, subject } = contactData;
            
            const mailOptions = {
                from: process.env.EMAIL_FROM || 'LUXE Support <noreply@luxe.com>',
                to: email,
                subject: `Thank you for contacting LUXE - We've received your message`,
                html: this.generateCustomerConfirmationTemplate({
                    name,
                    subject,
                    timestamp: new Date().toLocaleString()
                })
            };

            const info = await this.transporter.sendMail(mailOptions);
            
            console.log('✅ Customer confirmation sent:', info.messageId);
            
            if (info.preview) {
                console.log('🔗 Preview URL:', nodemailer.getTestMessageUrl(info));
            }

            return { 
                success: true, 
                messageId: info.messageId,
                previewUrl: info.preview ? nodemailer.getTestMessageUrl(info) : null
            };

        } catch (error) {
            console.error('❌ Failed to send customer confirmation:', error);
            return { success: false, message: error.message };
        }
    }

    // Send newsletter welcome email
    async sendNewsletterWelcome(email) {
        if (!this.isConfigured) {
            console.log('📧 Email service not configured, skipping newsletter welcome');
            return { success: false, message: 'Email service not configured' };
        }

        try {
            const mailOptions = {
                from: process.env.EMAIL_FROM || 'LUXE Support <noreply@luxe.com>',
                to: email,
                subject: '🎉 Welcome to LUXE - Your Premium Fashion Journey Begins',
                html: this.generateNewsletterWelcomeTemplate({ email })
            };

            const info = await this.transporter.sendMail(mailOptions);
            
            console.log('✅ Newsletter welcome sent:', info.messageId);
            
            return { 
                success: true, 
                messageId: info.messageId,
                previewUrl: info.preview ? nodemailer.getTestMessageUrl(info) : null
            };

        } catch (error) {
            console.error('❌ Failed to send newsletter welcome:', error);
            return { success: false, message: error.message };
        }
    }

    // Generate admin notification email template
    generateAdminNotificationTemplate(data) {
        return `
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="utf-8">
            <title>New Contact Message - LUXE</title>
            <style>
                body { font-family: 'Arial', sans-serif; line-height: 1.6; color: #333; }
                .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
                .content { background: #f8f9fa; padding: 30px; border-radius: 0 0 10px 10px; }
                .field { margin: 15px 0; padding: 15px; background: white; border-radius: 8px; border-left: 4px solid #667eea; }
                .field-label { font-weight: bold; color: #667eea; margin-bottom: 5px; }
                .field-value { color: #333; }
                .footer { text-align: center; margin-top: 30px; color: #666; font-size: 12px; }
                .button { display: inline-block; background: #667eea; color: white; padding: 12px 25px; text-decoration: none; border-radius: 6px; margin: 10px 0; }
            </style>
        </head>
        <body>
            <div class="container">
                <div class="header">
                    <h1>🆕 New Contact Message</h1>
                    <p>Someone has contacted LUXE through the website</p>
                </div>
                
                <div class="content">
                    <div class="field">
                        <div class="field-label">👤 Name:</div>
                        <div class="field-value">${data.name}</div>
                    </div>
                    
                    <div class="field">
                        <div class="field-label">📧 Email:</div>
                        <div class="field-value">${data.email}</div>
                    </div>
                    
                    <div class="field">
                        <div class="field-label">📋 Subject:</div>
                        <div class="field-value">${data.subject}</div>
                    </div>
                    
                    <div class="field">
                        <div class="field-label">💬 Message:</div>
                        <div class="field-value">${data.message.replace(/\n/g, '<br>')}</div>
                    </div>
                    
                    <div class="field">
                        <div class="field-label">🕐 Received:</div>
                        <div class="field-value">${data.timestamp}</div>
                    </div>
                    
                    <div style="text-align: center; margin-top: 30px;">
                        <a href="http://localhost:5000/admin" class="button">View in Admin Panel</a>
                    </div>
                </div>
                
                <div class="footer">
                    <p>This email was sent automatically from the LUXE contact form.</p>
                    <p>Please reply to the customer's email address: ${data.email}</p>
                </div>
            </div>
        </body>
        </html>
        `;
    }

    // Generate customer confirmation email template
    generateCustomerConfirmationTemplate(data) {
        return `
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="utf-8">
            <title>Thank You - LUXE</title>
            <style>
                body { font-family: 'Arial', sans-serif; line-height: 1.6; color: #333; }
                .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 40px; text-align: center; border-radius: 10px 10px 0 0; }
                .content { background: #f8f9fa; padding: 40px; border-radius: 0 0 10px 10px; }
                .highlight { background: white; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #667eea; }
                .footer { text-align: center; margin-top: 30px; color: #666; font-size: 14px; }
                .button { display: inline-block; background: #667eea; color: white; padding: 15px 30px; text-decoration: none; border-radius: 6px; margin: 20px 0; }
                .social { margin: 20px 0; }
                .social a { color: #667eea; text-decoration: none; margin: 0 10px; }
            </style>
        </head>
        <body>
            <div class="container">
                <div class="header">
                    <h1>✨ LUXE</h1>
                    <h2>Thank You for Contacting Us!</h2>
                </div>
                
                <div class="content">
                    <p>Dear ${data.name},</p>
                    
                    <p>Thank you for reaching out to LUXE. We've successfully received your message and our team will review it shortly.</p>
                    
                    <div class="highlight">
                        <strong>📋 Your Message Subject:</strong> ${data.subject}<br>
                        <strong>🕐 Received:</strong> ${data.timestamp}<br>
                        <strong>⏱️ Expected Response Time:</strong> Within 24 hours
                    </div>
                    
                    <p>We appreciate your interest in LUXE and will get back to you as soon as possible. In the meantime, feel free to explore our latest collections and stay updated with our premium fashion trends.</p>
                    
                    <div style="text-align: center;">
                        <a href="http://localhost:5000" class="button">Visit Our Website</a>
                    </div>
                    
                    <div class="social">
                        <p style="text-align: center; margin-top: 30px;">
                            <strong>Follow LUXE:</strong><br>
                            <a href="#">Instagram</a> • 
                            <a href="#">Facebook</a> • 
                            <a href="#">Twitter</a> • 
                            <a href="#">Pinterest</a>
                        </p>
                    </div>
                </div>
                
                <div class="footer">
                    <p>Best regards,<br><strong>The LUXE Team</strong></p>
                    <p>If you need immediate assistance, please call us at (555) 123-LUXE</p>
                    <p>This is an automated message. Please do not reply to this email.</p>
                </div>
            </div>
        </body>
        </html>
        `;
    }

    // Generate newsletter welcome email template
    generateNewsletterWelcomeTemplate(data) {
        return `
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="utf-8">
            <title>Welcome to LUXE Newsletter</title>
            <style>
                body { font-family: 'Arial', sans-serif; line-height: 1.6; color: #333; }
                .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 40px; text-align: center; border-radius: 10px 10px 0 0; }
                .content { background: #f8f9fa; padding: 40px; border-radius: 0 0 10px 10px; }
                .benefit { background: white; padding: 20px; margin: 15px 0; border-radius: 8px; border-left: 4px solid #667eea; }
                .footer { text-align: center; margin-top: 30px; color: #666; font-size: 14px; }
                .button { display: inline-block; background: #667eea; color: white; padding: 15px 30px; text-decoration: none; border-radius: 6px; margin: 20px 0; }
            </style>
        </head>
        <body>
            <div class="container">
                <div class="header">
                    <h1>🎉 Welcome to LUXE</h1>
                    <p>Your Premium Fashion Journey Begins Now</p>
                </div>
                
                <div class="content">
                    <p>Hello Fashion Enthusiast,</p>
                    
                    <p>Welcome to the LUXE family! We're thrilled to have you join our community of style-conscious individuals who appreciate premium fashion and timeless elegance.</p>
                    
                    <h3>🌟 What You Can Expect:</h3>
                    
                    <div class="benefit">
                        <strong>✨ Exclusive Collections</strong><br>
                        Be the first to discover our latest premium collections before anyone else.
                    </div>
                    
                    <div class="benefit">
                        <strong>🎯 Personal Style Tips</strong><br>
                        Receive curated fashion advice and styling tips from our expert team.
                    </div>
                    
                    <div class="benefit">
                        <strong>🏷️ Special Offers</strong><br>
                        Enjoy exclusive discounts and early access to sales events.
                    </div>
                    
                    <div class="benefit">
                        <strong>📰 Fashion Insights</strong><br>
                        Stay updated with the latest trends and fashion industry news.
                    </div>
                    
                    <div style="text-align: center;">
                        <a href="http://localhost:5000" class="button">Start Shopping</a>
                    </div>
                </div>
                
                <div class="footer">
                    <p>Thank you for choosing LUXE</p>
                    <p>Follow us on social media for daily style inspiration</p>
                    <p>If you wish to unsubscribe, <a href="#">click here</a></p>
                </div>
            </div>
        </body>
        </html>
        `;
    }

    // Test email functionality
    async sendTestEmail(toEmail) {
        if (!this.isConfigured) {
            return { success: false, message: 'Email service not configured' };
        }

        try {
            const mailOptions = {
                from: process.env.EMAIL_FROM || 'LUXE Support <noreply@luxe.com>',
                to: toEmail,
                subject: '🧪 LUXE Email Service Test',
                html: `
                    <h2>✅ Email Service is Working!</h2>
                    <p>This is a test email from the LUXE email service.</p>
                    <p>Timestamp: ${new Date().toLocaleString()}</p>
                    <p>If you received this email, the email service is configured correctly.</p>
                `
            };

            const info = await this.transporter.sendMail(mailOptions);
            
            return { 
                success: true, 
                messageId: info.messageId,
                previewUrl: info.preview ? nodemailer.getTestMessageUrl(info) : null
            };

        } catch (error) {
            return { success: false, message: error.message };
        }
    }
}

// Create and export a single instance
const emailService = new EmailService();
module.exports = emailService;
