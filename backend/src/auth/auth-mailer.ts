import nodemailer from 'nodemailer';

type PasswordResetEmail = {
  recipient: string;
  resetUrl: string;
};

type VerificationEmail = {
  recipient: string;
  verificationUrl: string;
};

function requireEnvironmentValue(name: string): string {
  const value = process.env[name]?.trim();

  if (!value) {
    throw new Error(`${name} is required to send authentication emails.`);
  }

  return value;
}

async function sendAuthEmail(options: {
  recipient: string;
  subject: string;
  text: string;
}): Promise<void> {
  const host = requireEnvironmentValue('SMTP_HOST');
  const from = requireEnvironmentValue('SMTP_FROM');
  const port = Number(process.env.SMTP_PORT ?? 587);
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS;

  if (!Number.isInteger(port) || port <= 0 || port > 65535) {
    throw new Error('SMTP_PORT must be a valid TCP port number.');
  }

  if ((user && !pass) || (!user && pass)) {
    throw new Error('SMTP_USER and SMTP_PASS must be configured together.');
  }

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: process.env.SMTP_SECURE === 'true',
    auth: user && pass ? { user, pass } : undefined,
  });

  await transporter.sendMail({
    from,
    to: options.recipient,
    subject: options.subject,
    text: options.text,
  });
}

export async function sendPasswordResetEmail({
  recipient,
  resetUrl,
}: PasswordResetEmail): Promise<void> {
  await sendAuthEmail({
    recipient,
    subject: 'めぐり結び パスワード再設定',
    text: `次のURLからパスワードを再設定してください。\n\n${resetUrl}\n\nこの操作に心当たりがない場合は、このメールを破棄してください。`,
  });
}

export async function sendVerificationEmail({
  recipient,
  verificationUrl,
}: VerificationEmail): Promise<void> {
  await sendAuthEmail({
    recipient,
    subject: 'めぐり結び メールアドレス確認',
    text: `次のURLからメールアドレスを確認してください。\n\n${verificationUrl}\n\nこの操作に心当たりがない場合は、このメールを破棄してください。`,
  });
}
