import type {BookFormat} from '@/lib/store/types';

type EmailLocale = 'en' | 'fr' | 'ar';

type EmailCopy = {
  welcomeSubject: string;
  welcomeTitle: string;
  welcomeGreeting: (name: string) => string;
  welcomeBody: string;
  accountLink: string;
  orderSubject: (orderNumber: string) => string;
  orderTitle: string;
  orderGreeting: (name: string) => string;
  orderIntro: (orderNumber: string) => string;
  itemHeading: string;
  item: string;
  quantity: string;
  amount: string;
  subtotal: string;
  orderNotice: string;
  ebook: string;
  paperback: string;
  signoff: string;
  newsletterSubject: string;
  newsletterTitle: string;
  newsletterBody: string;
  newsletterUnsubscribe: string;
  resetSubject: string;
  resetTitle: string;
  resetGreeting: (name: string) => string;
  resetBody: string;
  resetLink: string;
  resetExpiry: string;
  verifySubject: string;
  verifyTitle: string;
  verifyBody: string;
  verifyLink: string;
  verifyExpiry: string;
};

const emailCopy: Record<EmailLocale, EmailCopy> = {
  en: {
    welcomeSubject: 'Welcome to Krabben Books',
    welcomeTitle: 'Welcome to Krabben Books',
    welcomeGreeting: (name) => `Hello ${name},`,
    welcomeBody: 'Your account is ready. Explore the collection and manage your orders from your account.',
    accountLink: 'Go to your account',
    orderSubject: (orderNumber) => `Order request received: ${orderNumber}`,
    orderTitle: 'We received your order request',
    orderGreeting: (name) => `Hello ${name},`,
    orderIntro: (orderNumber) => `Your order request ${orderNumber} has been received.`,
    itemHeading: 'Items',
    item: 'Item',
    quantity: 'Qty',
    amount: 'Amount',
    subtotal: 'Subtotal',
    orderNotice: 'This is an order request, not a payment confirmation. No payment has been taken. The store will confirm availability, delivery where applicable, and payment separately.',
    ebook: 'Ebook',
    paperback: 'Paperback',
    signoff: 'Krabben Books',
    newsletterSubject: 'You are subscribed to Krabben Books updates',
    newsletterTitle: 'Thanks for subscribing',
    newsletterBody: 'You will receive occasional book and notebook recommendations from Krabben Books. If you did not request this, use the link below to unsubscribe.',
    newsletterUnsubscribe: 'Unsubscribe',
    resetSubject: 'Reset your Krabben Books password',
    resetTitle: 'Reset your password',
    resetGreeting: (name) => `Hello ${name},`,
    resetBody: 'We received a request to reset your password. Use the button below to choose a new one.',
    resetLink: 'Choose a new password',
    resetExpiry: 'This link expires in 1 hour. If you did not request a reset, you can ignore this email.',
    verifySubject: 'Confirm your email for Krabben Books',
    verifyTitle: 'Confirm your email address',
    verifyBody: 'Welcome to Krabben Books. Confirm your email address so we can send order updates and keep your account secure.',
    verifyLink: 'Confirm my email',
    verifyExpiry: 'This link expires in 1 hour. You can request a new one from your account. If you did not create an account, you can ignore this email.',
  },
  fr: {
    welcomeSubject: 'Bienvenue chez Krabben Books',
    welcomeTitle: 'Bienvenue chez Krabben Books',
    welcomeGreeting: (name) => `Bonjour ${name},`,
    welcomeBody: 'Votre compte est prêt. Découvrez la collection et gérez vos commandes depuis votre compte.',
    accountLink: 'Accéder à votre compte',
    orderSubject: (orderNumber) => `Demande de commande reçue : ${orderNumber}`,
    orderTitle: 'Votre demande de commande a bien été reçue',
    orderGreeting: (name) => `Bonjour ${name},`,
    orderIntro: (orderNumber) => `Votre demande de commande ${orderNumber} a bien été reçue.`,
    itemHeading: 'Articles',
    item: 'Article',
    quantity: 'Qté',
    amount: 'Montant',
    subtotal: 'Sous-total',
    orderNotice: 'Il s’agit d’une demande de commande, et non d’une confirmation de paiement. Aucun paiement n’a été effectué. La boutique confirmera séparément la disponibilité, la livraison le cas échéant et le paiement.',
    ebook: 'Livre numérique',
    paperback: 'Livre broché',
    signoff: 'Krabben Books',
    newsletterSubject: 'Vous êtes inscrit aux nouvelles de Krabben Books',
    newsletterTitle: 'Merci pour votre inscription',
    newsletterBody: 'Vous recevrez de temps en temps des recommandations de livres et de carnets de Krabben Books. Si vous n’êtes pas à l’origine de cette demande, utilisez le lien ci-dessous pour vous désinscrire.',
    newsletterUnsubscribe: 'Se désinscrire',
    resetSubject: 'Réinitialisez votre mot de passe Krabben Books',
    resetTitle: 'Réinitialiser votre mot de passe',
    resetGreeting: (name) => `Bonjour ${name},`,
    resetBody: 'Nous avons reçu une demande de réinitialisation de votre mot de passe. Utilisez le bouton ci-dessous pour en choisir un nouveau.',
    resetLink: 'Choisir un nouveau mot de passe',
    resetExpiry: 'Ce lien expire dans 1 heure. Si vous n’êtes pas à l’origine de cette demande, ignorez cet e-mail.',
    verifySubject: 'Confirmez votre e-mail pour Krabben Books',
    verifyTitle: 'Confirmez votre adresse e-mail',
    verifyBody: 'Bienvenue chez Krabben Books. Confirmez votre adresse e-mail pour recevoir le suivi de vos commandes et sécuriser votre compte.',
    verifyLink: 'Confirmer mon e-mail',
    verifyExpiry: 'Ce lien expire dans 1 heure. Vous pouvez en demander un nouveau depuis votre compte. Si vous n’avez pas créé de compte, ignorez cet e-mail.',
  },
  ar: {
    welcomeSubject: 'مرحبًا بك في كتب كرابن',
    welcomeTitle: 'مرحبًا بك في كتب كرابن',
    welcomeGreeting: (name) => `مرحبًا ${name}،`,
    welcomeBody: 'أصبح حسابك جاهزًا. اكتشف المجموعة وأدر طلباتك من حسابك.',
    accountLink: 'الانتقال إلى حسابك',
    orderSubject: (orderNumber) => `تم استلام طلبك: ${orderNumber}`,
    orderTitle: 'تم استلام طلبك',
    orderGreeting: (name) => `مرحبًا ${name}،`,
    orderIntro: (orderNumber) => `تم استلام طلبك رقم ${orderNumber}.`,
    itemHeading: 'المنتجات',
    item: 'المنتج',
    quantity: 'الكمية',
    amount: 'المبلغ',
    subtotal: 'المجموع الفرعي',
    orderNotice: 'هذا طلب شراء وليس تأكيدًا للدفع. لم يتم تحصيل أي مبلغ. سيؤكد المتجر التوفر والتوصيل عند انطباقه والدفع بشكل منفصل.',
    ebook: 'كتاب إلكتروني',
    paperback: 'كتاب ورقي',
    signoff: 'كتب كرابن',
    newsletterSubject: 'تم اشتراكك في تحديثات كتب كرابن',
    newsletterTitle: 'شكرًا لاشتراكك',
    newsletterBody: 'ستصلك من حين لآخر توصيات بالكتب والدفاتر من كتب كرابن. إذا لم تطلب ذلك، استخدم الرابط أدناه لإلغاء الاشتراك.',
    newsletterUnsubscribe: 'إلغاء الاشتراك',
    resetSubject: 'إعادة تعيين كلمة مرور كتب كرابن',
    resetTitle: 'إعادة تعيين كلمة المرور',
    resetGreeting: (name) => `مرحبًا ${name}،`,
    resetBody: 'تلقّينا طلبًا لإعادة تعيين كلمة المرور الخاصة بك. استخدم الزر أدناه لاختيار كلمة مرور جديدة.',
    resetLink: 'اختيار كلمة مرور جديدة',
    resetExpiry: 'تنتهي صلاحية هذا الرابط خلال ساعة واحدة. إذا لم تطلب إعادة التعيين، يمكنك تجاهل هذا البريد.',
    verifySubject: 'أكّد بريدك الإلكتروني لدى كتب كرابن',
    verifyTitle: 'تأكيد عنوان بريدك الإلكتروني',
    verifyBody: 'مرحبًا بك في كتب كرابن. أكّد عنوان بريدك الإلكتروني حتى نتمكن من إرسال تحديثات الطلبات والحفاظ على أمان حسابك.',
    verifyLink: 'تأكيد بريدي الإلكتروني',
    verifyExpiry: 'تنتهي صلاحية هذا الرابط خلال ساعة واحدة. يمكنك طلب رابط جديد من حسابك. إذا لم تنشئ حسابًا، يمكنك تجاهل هذا البريد.',
  },
};

type EmailMessage = {
  to: string;
  subject: string;
  text: string;
  html: string;
};

type WelcomeEmailInput = {
  email: string;
  name: string;
  locale: string;
};

type OrderEmailInput = WelcomeEmailInput & {
  orderNumber: string;
  currency: string;
  subtotalMinor: number;
  items: Array<{
    title: string;
    format: BookFormat;
    quantity: number;
    lineTotalMinor: number;
  }>;
};

const siteUrl = new URL(process.env.SITE_URL ?? 'https://krabben.co.uk').origin;

function normalizeLocale(locale: string): EmailLocale {
  return locale === 'fr' || locale === 'ar' ? locale : 'en';
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character]!);
}

function formatPrice(locale: EmailLocale, currency: string, amountMinor: number): string {
  return new Intl.NumberFormat(locale, {style: 'currency', currency}).format(amountMinor / 100);
}

function renderHtml(locale: EmailLocale, title: string, content: string): string {
  const direction = locale === 'ar' ? 'rtl' : 'ltr';
  return `<!doctype html>
<html lang="${locale}" dir="${direction}">
  <body style="margin:0;background:#f6f4ed;color:#171717;font-family:Arial,Helvetica,sans-serif;">
    <main style="max-width:600px;margin:0 auto;padding:32px 20px;">
      <div style="height:5px;background:#ffd612;"></div>
      <div style="padding:32px 28px;background:#ffffff;">
        <h1 style="margin:0 0 24px;font-size:26px;line-height:1.25;color:#171717;">${escapeHtml(title)}</h1>
        ${content}
        <p style="margin:28px 0 0;color:#171717;">${escapeHtml(emailCopy[locale].signoff)}</p>
      </div>
    </main>
  </body>
</html>`;
}

function paragraph(value: string): string {
  return `<p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:#292929;">${escapeHtml(value)}</p>`;
}

export function createWelcomeEmail({email, name, locale: rawLocale}: WelcomeEmailInput): EmailMessage {
  const locale = normalizeLocale(rawLocale);
  const copy = emailCopy[locale];
  const accountUrl = `${siteUrl}/${locale}/account`;
  const html = renderHtml(
    locale,
    copy.welcomeTitle,
    `${paragraph(copy.welcomeGreeting(name))}
      ${paragraph(copy.welcomeBody)}
      <p style="margin:24px 0 0;">
        <a href="${escapeHtml(accountUrl)}" style="display:inline-block;padding:12px 18px;background:#ffd612;color:#171717;font-size:15px;font-weight:700;text-decoration:none;">${escapeHtml(copy.accountLink)}</a>
      </p>`
  );
  const text = [
    copy.welcomeTitle,
    '',
    copy.welcomeGreeting(name),
    copy.welcomeBody,
    `${copy.accountLink}: ${accountUrl}`,
    '',
    copy.signoff,
  ].join('\n');

  return {to: email, subject: copy.welcomeSubject, text, html};
}

export function createOrderConfirmationEmail({
  email,
  name,
  locale: rawLocale,
  orderNumber,
  currency,
  subtotalMinor,
  items,
}: OrderEmailInput): EmailMessage {
  const locale = normalizeLocale(rawLocale);
  const copy = emailCopy[locale];
  const rows = items.map((item) => {
    const format = item.format === 'ebook' ? copy.ebook : copy.paperback;
    const title = escapeHtml(item.title);
    const amount = escapeHtml(formatPrice(locale, currency, item.lineTotalMinor));
    return `<tr>
      <td style="padding:12px 8px;border-bottom:1px solid #e8e6df;">${title}<br><span style="font-size:13px;color:#555555;">${escapeHtml(format)}</span></td>
      <td style="padding:12px 8px;border-bottom:1px solid #e8e6df;text-align:center;">${item.quantity}</td>
      <td style="padding:12px 8px;border-bottom:1px solid #e8e6df;text-align:end;white-space:nowrap;">${amount}</td>
    </tr>`;
  }).join('');
  const subtotal = escapeHtml(formatPrice(locale, currency, subtotalMinor));
  const html = renderHtml(
    locale,
    copy.orderTitle,
    `${paragraph(copy.orderGreeting(name))}
      ${paragraph(copy.orderIntro(orderNumber))}
      <table style="width:100%;margin:24px 0;border-collapse:collapse;font-size:14px;line-height:1.5;">
        <thead>
          <tr>
            <th scope="col" style="padding:8px;text-align:start;border-bottom:1px solid #171717;">${escapeHtml(copy.item)}</th>
            <th scope="col" style="padding:8px;text-align:center;border-bottom:1px solid #171717;">${escapeHtml(copy.quantity)}</th>
            <th scope="col" style="padding:8px;text-align:end;border-bottom:1px solid #171717;">${escapeHtml(copy.amount)}</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
      <p style="margin:0 0 20px;text-align:end;font-weight:700;">${escapeHtml(copy.subtotal)}: ${subtotal}</p>
      ${paragraph(copy.orderNotice)}`
  );
  const textItems = items.map((item) => {
    const format = item.format === 'ebook' ? copy.ebook : copy.paperback;
    return `- ${item.title} (${format}) x ${item.quantity}: ${formatPrice(locale, currency, item.lineTotalMinor)}`;
  });
  const text = [
    copy.orderTitle,
    '',
    copy.orderGreeting(name),
    copy.orderIntro(orderNumber),
    '',
    copy.itemHeading,
    ...textItems,
    `${copy.subtotal}: ${formatPrice(locale, currency, subtotalMinor)}`,
    '',
    copy.orderNotice,
    '',
    copy.signoff,
  ].join('\n');

  return {to: email, subject: copy.orderSubject(orderNumber), text, html};
}

const RETRYABLE = new Set([429, 500, 502, 503, 504]);

/**
 * Sends one message through OquMail's HTTPS API. The From address is fixed by
 * the mailbox that owns the API key; only `fromName` is set here. 202 means
 * queued. Rate limits and transient server errors are retried once.
 */
async function sendEmail(message: EmailMessage): Promise<boolean> {
  const apiKey = process.env.OQUMAIL_API_KEY;
  if (!apiKey) {
    console.error('OquMail is not configured; the transactional email was not sent.');
    return false;
  }

  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const response = await fetch('https://api.oqumail.com/api/v1/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({...message, to: [message.to], fromName: 'Krabben Books'}),
        signal: AbortSignal.timeout(10_000),
      });

      if (response.status === 202) {
        const receipt = await response.json().catch(() => ({})) as {id?: string};
        console.info('OquMail accepted a transactional email.', {id: receipt.id ?? 'unknown'});
        return true;
      }
      if (attempt === 1 && RETRYABLE.has(response.status)) {
        await new Promise((resolve) => setTimeout(resolve, 1500));
        continue;
      }
      console.error('OquMail rejected a transactional email.', {
        status: response.status,
        detail: (await response.text().catch(() => '')).slice(0, 300),
      });
      return false;
    } catch (error) {
      if (attempt === 1) continue;
      console.error(
        'OquMail could not be reached to send a transactional email.',
        error instanceof Error ? error.message : 'Unknown network error'
      );
    }
  }
  return false;
}

export function sendWelcomeEmail(input: WelcomeEmailInput): Promise<boolean> {
  try {
    return sendEmail(createWelcomeEmail(input));
  } catch (error) {
    console.error('Unable to prepare the account welcome email.', error);
    return Promise.resolve(false);
  }
}

export function sendOrderConfirmationEmail(input: OrderEmailInput): Promise<boolean> {
  try {
    return sendEmail(createOrderConfirmationEmail(input));
  } catch (error) {
    console.error('Unable to prepare the order confirmation email.', error);
    return Promise.resolve(false);
  }
}

export function sendNewsletterConfirmationEmail({
  email,
  locale: rawLocale,
  unsubscribeToken
}: {email: string; locale: string; unsubscribeToken: string}): Promise<boolean> {
  const locale = normalizeLocale(rawLocale);
  const copy = emailCopy[locale];
  const unsubscribeUrl = `${siteUrl}/api/newsletter/unsubscribe?token=${encodeURIComponent(unsubscribeToken)}&l=${locale}`;
  const html = renderHtml(
    locale,
    copy.newsletterTitle,
    `${paragraph(copy.newsletterBody)}
      <p style="margin:24px 0 0;"><a href="${escapeHtml(unsubscribeUrl)}" style="color:#171717;">${escapeHtml(copy.newsletterUnsubscribe)}</a></p>`
  );
  const text = [copy.newsletterTitle, '', copy.newsletterBody, `${copy.newsletterUnsubscribe}: ${unsubscribeUrl}`, '', copy.signoff].join('\n');
  return sendEmail({to: email, subject: copy.newsletterSubject, text, html});
}

export function sendPasswordResetEmail({
  email,
  name,
  locale: rawLocale,
  userId,
  secret
}: {email: string; name: string; locale: string; userId: string; secret: string}): Promise<boolean> {
  try {
    const locale = normalizeLocale(rawLocale);
    const copy = emailCopy[locale];
    const resetUrl = `${siteUrl}/${locale}/account/reset?userId=${encodeURIComponent(userId)}&secret=${encodeURIComponent(secret)}`;
    const html = renderHtml(
      locale,
      copy.resetTitle,
      `${paragraph(copy.resetGreeting(name))}
        ${paragraph(copy.resetBody)}
        <p style="margin:24px 0 0;">
          <a href="${escapeHtml(resetUrl)}" style="display:inline-block;padding:12px 18px;background:#ffd612;color:#171717;font-size:15px;font-weight:700;text-decoration:none;">${escapeHtml(copy.resetLink)}</a>
        </p>
        ${paragraph(copy.resetExpiry)}`
    );
    const text = [
      copy.resetTitle,
      '',
      copy.resetGreeting(name),
      copy.resetBody,
      `${copy.resetLink}: ${resetUrl}`,
      copy.resetExpiry,
      '',
      copy.signoff,
    ].join('\n');
    return sendEmail({to: email, subject: copy.resetSubject, text, html});
  } catch (error) {
    console.error('Unable to prepare the password reset email.', error);
    return Promise.resolve(false);
  }
}

export type VerificationEmailInput = {
  email: string;
  name: string;
  locale: string;
  userId: string;
  secret: string;
};

export function createVerificationEmail({
  email,
  name,
  locale: rawLocale,
  userId,
  secret
}: VerificationEmailInput): EmailMessage {
  const locale = normalizeLocale(rawLocale);
  const copy = emailCopy[locale];
  const verifyUrl = `${siteUrl}/${locale}/account/verify?userId=${encodeURIComponent(userId)}&secret=${encodeURIComponent(secret)}`;
  const html = renderHtml(
    locale,
    copy.verifyTitle,
    `${paragraph(copy.welcomeGreeting(name))}
      ${paragraph(copy.verifyBody)}
      <p style="margin:24px 0 0;">
        <a href="${escapeHtml(verifyUrl)}" style="display:inline-block;padding:12px 18px;background:#ffd612;color:#171717;font-size:15px;font-weight:700;text-decoration:none;">${escapeHtml(copy.verifyLink)}</a>
      </p>
      ${paragraph(copy.verifyExpiry)}`
  );
  const text = [
    copy.verifyTitle,
    '',
    copy.welcomeGreeting(name),
    copy.verifyBody,
    `${copy.verifyLink}: ${verifyUrl}`,
    copy.verifyExpiry,
    '',
    copy.signoff,
  ].join('\n');
  return {to: email, subject: copy.verifySubject, text, html};
}

export function sendVerificationEmail(input: VerificationEmailInput): Promise<boolean> {
  try {
    return sendEmail(createVerificationEmail(input));
  } catch (error) {
    console.error('Unable to prepare the email verification message.', error);
    return Promise.resolve(false);
  }
}

/**
 * Operational notification to the store team (new inbox messages, questions to
 * answer). Sent only when STAFF_NOTIFICATION_EMAIL is configured.
 */
export function sendStaffNotification({subject, lines}: {subject: string; lines: string[]}): Promise<boolean> {
  const to = process.env.STAFF_NOTIFICATION_EMAIL?.trim();
  if (!to || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) return Promise.resolve(false);
  const text = [...lines, '', `${siteUrl}/en/admin/catalog`].join('\n');
  const html = renderHtml('en', subject, lines.map((line) => paragraph(line)).join('') +
    `<p style="margin:24px 0 0;"><a href="${escapeHtml(`${siteUrl}/en/admin/catalog`)}" style="color:#171717;">Open the admin</a></p>`);
  return sendEmail({to, subject: `[Krabben Books] ${subject}`, text, html});
}
