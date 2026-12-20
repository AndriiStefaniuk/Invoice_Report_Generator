package stefaniuk.exceptions;

/**
 * thrown when the user exceeds the maximum number of failed verification code attempts
 */
public class VerificationAttemptsExceededException extends RuntimeException {

    public VerificationAttemptsExceededException(String message) {
        super(message);
    }
}