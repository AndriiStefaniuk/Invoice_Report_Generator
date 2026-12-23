package stefaniuk.email;

/**
 * Builds HTML email bodies for Chuhax verification emails
 */
public class ConfirmationEmailTemplateBuilder {
    /**
     * Generates an HTML email body displaying the confirmation code in individual boxes.
     * Precondition: confirmationCode is non-null and non-blank
     * @param confirmationCode 6-character alphanumeric verification code
     * @return formatted HTML string ready for MimeMessage.setContent(..., "text/html; charset=utf-8")
     */
    public static String buildVerificationEmailHtml(String confirmationCode) {
        String code = confirmationCode.trim().toUpperCase();

        StringBuilder codeBoxesHtml = new StringBuilder();
        for (int i = 0; i < code.length(); i++) {
            char ch = code.charAt(i);
            codeBoxesHtml.append(String.format("""
                <td style="padding: 0 3px;">
                  <div class="code-box" style="width: 42px; height: 50px; line-height: 50px; text-align: center;
                              border: 1.5px solid #e0e0e0; border-radius: 8px; box-sizing: border-box;
                              font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif;
                              font-size: 22px; font-weight: 600; color: #333333;
                              background-color: #ffffff;">%c</div>
                </td>
                """, ch));
        }

        return """
            <!DOCTYPE html>
            <html>
            <head>
              <meta charset="UTF-8">
              <meta name="viewport" content="width=device-width, initial-scale=1.0">
              <style>
                @media only screen and (max-width: 480px) {
                  .outer-cell {
                    padding: 16px 12px !important;
                  }
                  .card-cell {
                    padding: 24px 16px !important;
                  }
                  .code-box {
                    width: 38px !important;
                    height: 46px !important;
                    line-height: 46px !important;
                    font-size: 20px !important;
                  }
                }
              </style>
            </head>
            <body style="margin: 0; padding: 0; background-color: #f6f8fa;
                         font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif;
                         -webkit-text-size-adjust: 100%%; -ms-text-size-adjust: 100%%;">
              <table role="presentation" width="100%%" cellspacing="0" cellpadding="0" border="0"
                     style="background-color: #f6f8fa;">
                <tr>
                  <td align="center" class="outer-cell" style="padding: 24px 16px;">
                    <table role="presentation" width="100%%" cellspacing="0" cellpadding="0" border="0"
                           style="max-width: 460px; background-color: #ffffff; border-radius: 12px;
                                  border: 1px solid #e5e7eb; border-collapse: separate;">
                      <tr>
                        <td class="card-cell" style="padding: 32px 24px;">
                          <table role="presentation" width="100%%" cellspacing="0" cellpadding="0" border="0">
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
                                <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin: 0 auto;">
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
                                This code expires in 5 minutes.<br/>
                                If you did not request this email or have not registered for Chuhax, you can safely ignore it.
                              </td>
                            </tr>
                          </table>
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