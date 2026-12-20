package stefaniuk.exceptions;

/**
 * thrown when sending an email fails due to an SMTP or delivery error
 */
public class EmailDeliveryException extends RuntimeException {

  public EmailDeliveryException(String message, Throwable cause) {
    super(message, cause);
  }
}