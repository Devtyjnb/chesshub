// Sends email through Brevo's web API (works on free hosting, unlike SMTP).
// With no BREVO_API_KEY set, the message is printed in the terminal instead,
// so you can test locally without any account.
export async function sendMail(to, subject, html, text) {
  const key = process.env.BREVO_API_KEY;

  if (!key) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("Email is not configured");
    }
    console.log(`\n[email not sent: no BREVO_API_KEY]\nTo: ${to}\n${subject}\n${text}\n`);
    return;
  }

  const res = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": key, "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({
      sender: {
        name: process.env.MAIL_NAME || "ChessHub",
        email: process.env.MAIL_FROM,
      },
      to: [{ email: to }],
      subject,
      htmlContent: html,
      textContent: text,
    }),
  });

  if (!res.ok) {
    const body = await res.text();
    console.error("Brevo error:", res.status, body);
    throw new Error("Could not send the email");
  }
}