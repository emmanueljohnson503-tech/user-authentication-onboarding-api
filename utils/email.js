const { BrevoClient } = require('@getbrevo/brevo');

const client = new BrevoClient({
  apiKey: process.env.BREVO_API_KEY
});

const sendEmail = async (content) => {
  try {
    await client.transactionalEmails.sendTransacEmail({
      sender: {
        name: "Auth API",
        email: process.env.EMAIL
      },
      to: [{ 
        name: content.name,
        email: content.email
     }],
      subject: content.subject,
      htmlContent: content.htmlContent
    });
    console.log('Email sent successfully, response.messageId');
  } catch (error) {
    console.error('Error sending email:', error.message);
  }
};

module.exports = sendEmail;