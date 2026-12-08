/** Sends email. Replace the body with a real mailer (nodemailer or Resend) before launch. */
export async function sendMail(to: string, subject: string, text: string): Promise<void> {
  console.info(`[mail] to=${to} subject="${subject}"\n${text}`);
}
