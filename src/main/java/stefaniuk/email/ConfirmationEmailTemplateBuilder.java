package stefaniuk.email;

/**
 * Builds HTML email bodies for Chuhax verification emails.
 */
public class ConfirmationEmailTemplateBuilder {
    /**
     * Generates an HTML email body displaying the confirmation code in individual boxes.
     * Precondition: confirmationCode is non-null and non-blank.
     *
     * @param confirmationCode 6-character alphanumeric verification code
     * @return formatted HTML string ready for MimeMessage.setContent(..., "text/html; charset=utf-8")
     */
    public static String buildVerificationEmailHtml(String confirmationCode) {
        String code = confirmationCode.trim().toUpperCase();

        // Build individual rounded character boxes matching the UI input style
        StringBuilder codeBoxesHtml = new StringBuilder();
        for (int i = 0; i < code.length(); i++) {
            char ch = code.charAt(i);
            codeBoxesHtml.append(String.format("""
                <td style="padding: 0 4px;">
                  <div style="width: 44px; height: 52px; line-height: 52px; text-align: center;
                              border: 1.5px solid #e0e0e0; border-radius: 8px;
                              font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif;
                              font-size: 24px; font-weight: 600; color: #333333;
                              background-color: #ffffff;">%c</div>
                </td>
                """, ch));
        }

        return """
            <!DOCTYPE html>
            <html>
            <body style="margin: 0; padding: 24px; background-color: #f6f8fa;
                         font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif;">
              <table role="presentation" width="100%%" cellspacing="0" cellpadding="0">
                <tr>
                  <td align="center">
                    <table role="presentation" width="460" cellspacing="0" cellpadding="0"
                           style="background-color: #ffffff; border-radius: 12px; padding: 32px;
                                  border: 1px solid #e5e7eb;">
                      <tr>
                        <td align="center" style="padding-bottom: 12px;">
                          <h2 style="margin: 0; font-size: 20px; color: #111827;">Verify your email</h2>
                        </td>
                      </tr>
                      <tr>
                        <td align="center" style="padding-bottom: 24px; color: #4b5563; font-size: 14px; line-height: 1.5;">
                          Enter the verification code below on the registration page to finish setting up your Chuhax account.
                        </td>
                      </tr>
                      <tr>
                        <td align="center" style="padding-bottom: 20px;">
                          <table role="presentation" cellspacing="0" cellpadding="0">
                            <tr>
                              %s
                            </tr>
                          </table>
                        </td>
                      </tr>
                      <tr>
                        <td align="center" style="padding-bottom: 24px;">
                          <div style="display: inline-block; padding: 8px 16px; background-color: #f3f4f6;
                                      border-radius: 6px; font-size: 13px; color: #374151;">
                            Easy copy: <strong style="letter-spacing: 2px; user-select: all;">%s</strong>
                          </div>
                        </td>
                      </tr>
                      <tr>
                        <td align="center" style="color: #6b7280; font-size: 12px; line-height: 1.5;
                                                  border-top: 1px solid #e5e7eb; padding-top: 16px;">
                          This code expires in 15 minutes.<br/>
                          If you did not request this email or have not registered for Chuhax, you can safely ignore it.
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
            </body>
            </html>
            """.formatted(codeBoxesHtml.toString(), code);
    }
}