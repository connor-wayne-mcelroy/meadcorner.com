import { Resend } from 'resend';

const FROM_ADDRESS = 'Batch Journal <hello@notify.journal.example.test>';

let cachedResend: Resend | null = null;

function getResend(): Resend | null {
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) return null;
    if (!cachedResend) cachedResend = new Resend(apiKey);
    return cachedResend;
}

function escapeHtml(value: string): string {
    return value
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

interface SendLikeNotificationArgs {
    to: string;
    recipeName: string;
    recipeId: number;
}

export async function sendLikeNotification({ to, recipeName, recipeId }: SendLikeNotificationArgs): Promise<void> {
    const resend = getResend();
    const webBase = process.env.WEB_BASE_URL ?? 'https://journal.example.test';
    if (!resend) {
        console.warn('[email] RESEND_API_KEY not set; skipping like notification');
        return;
    }

    const recipeUrl = `${webBase}/share/batch/${recipeId}`;
    const settingsUrl = `${webBase}/account`;
    const safeName = escapeHtml(recipeName);

    const html = `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8" /></head>
<body style="margin: 0; padding: 0; background: #f7f3ec; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
    <div style="background: #f7f3ec; padding: 32px 16px;">
        <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="max-width: 540px; width: 100%; background: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 1px 3px rgba(0,0,0,0.08);">
            <tr>
                <td style="background: #6c4a1f; padding: 20px 28px;">
                    <div style="color: #fff; font-size: 16px; font-weight: 700; letter-spacing: 0.5px;">BATCH JOURNAL</div>
                </td>
            </tr>
            <tr>
                <td style="padding: 36px 28px 8px;">
                    <div style="font-size: 40px; line-height: 1; margin-bottom: 16px;">&#x2764;&#xFE0F;</div>
                    <h1 style="margin: 0 0 12px; font-size: 22px; color: #1f1408; font-weight: 700;">Someone loved your recipe</h1>
                    <p style="margin: 0 0 6px; font-size: 15px; color: #555;">A fellow mead-maker just liked:</p>
                    <p style="margin: 0 0 28px; font-size: 20px; font-weight: 700; color: #6c4a1f;">${safeName}</p>
                    <p style="margin: 0 0 28px; font-size: 15px; line-height: 1.55; color: #444;">
                        Thank you for sharing your recipe with the community &mdash; it's makers like you who make Batch Journal what it is. Cheers, and keep brewing.
                    </p>
                    <p style="margin: 0 0 8px;">
                        <a href="${recipeUrl}" style="display: inline-block; background: #6c4a1f; color: #ffffff; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 15px;">View your recipe</a>
                    </p>
                </td>
            </tr>
            <tr>
                <td style="padding: 24px 28px 28px; border-top: 1px solid #f0ebe2; background: #faf7f1;">
                    <p style="margin: 0; font-size: 12px; color: #888; line-height: 1.5;">
                        You're getting this because you have a public recipe on Batch Journal.
                        <a href="${settingsUrl}" style="color: #6c4a1f; text-decoration: underline;">Manage email preferences</a>.
                    </p>
                </td>
            </tr>
        </table>
    </div>
</body>
</html>
    `.trim();

    const subject = `Someone liked "${recipeName}" on Batch Journal`;

    try {
        const { error } = await resend.emails.send({
            from: FROM_ADDRESS,
            to,
            subject,
            html,
        });
        if (error) throw error;
    } catch {
        console.error('[email] Failed to send like notification');
    }
}

interface SendCommentNotificationArgs {
    to: string;
    recipeName: string;
    recipeId: number;
    commenterLabel: string;
    commentExcerpt: string;
}

export async function sendCommentNotification({
    to,
    recipeName,
    recipeId,
    commenterLabel,
    commentExcerpt,
}: SendCommentNotificationArgs): Promise<void> {
    const resend = getResend();
    const webBase = process.env.WEB_BASE_URL ?? 'https://journal.example.test';
    if (!resend) {
        console.warn('[email] RESEND_API_KEY not set; skipping comment notification');
        return;
    }

    const recipeUrl = `${webBase}/share/batch/${recipeId}`;
    const settingsUrl = `${webBase}/account`;
    const safeName = escapeHtml(recipeName);
    const safeCommenter = escapeHtml(commenterLabel);
    const trimmed =
        commentExcerpt.length > 240 ? commentExcerpt.slice(0, 240) + '…' : commentExcerpt;
    const safeExcerpt = escapeHtml(trimmed);

    const html = `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8" /></head>
<body style="margin: 0; padding: 0; background: #f7f3ec; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
    <div style="background: #f7f3ec; padding: 32px 16px;">
        <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="max-width: 540px; width: 100%; background: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 1px 3px rgba(0,0,0,0.08);">
            <tr>
                <td style="background: #6c4a1f; padding: 20px 28px;">
                    <div style="color: #fff; font-size: 16px; font-weight: 700; letter-spacing: 0.5px;">BATCH JOURNAL</div>
                </td>
            </tr>
            <tr>
                <td style="padding: 36px 28px 8px;">
                    <div style="font-size: 40px; line-height: 1; margin-bottom: 16px;">&#x1F4AC;</div>
                    <h1 style="margin: 0 0 12px; font-size: 22px; color: #1f1408; font-weight: 700;">New comment on your recipe</h1>
                    <p style="margin: 0 0 6px; font-size: 15px; color: #555;"><strong style="color: #1f1408;">${safeCommenter}</strong> commented on:</p>
                    <p style="margin: 0 0 24px; font-size: 20px; font-weight: 700; color: #6c4a1f;">${safeName}</p>
                    <blockquote style="margin: 0 0 28px; padding: 16px 18px; background: #faf7f1; border-left: 3px solid #6c4a1f; border-radius: 4px; font-size: 15px; color: #333; line-height: 1.55; white-space: pre-wrap;">${safeExcerpt}</blockquote>
                    <p style="margin: 0 0 8px;">
                        <a href="${recipeUrl}" style="display: inline-block; background: #6c4a1f; color: #ffffff; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 15px;">View comment</a>
                    </p>
                </td>
            </tr>
            <tr>
                <td style="padding: 24px 28px 28px; border-top: 1px solid #f0ebe2; background: #faf7f1;">
                    <p style="margin: 0; font-size: 12px; color: #888; line-height: 1.5;">
                        You're getting this because someone commented on your public recipe.
                        <a href="${settingsUrl}" style="color: #6c4a1f; text-decoration: underline;">Manage email preferences</a>.
                    </p>
                </td>
            </tr>
        </table>
    </div>
</body>
</html>
    `.trim();

    const subject = `${commenterLabel} commented on "${recipeName}"`;

    try {
        const { error } = await resend.emails.send({
            from: FROM_ADDRESS,
            to,
            subject,
            html,
        });
        if (error) throw error;
    } catch {
        console.error('[email] Failed to send comment notification');
    }
}
