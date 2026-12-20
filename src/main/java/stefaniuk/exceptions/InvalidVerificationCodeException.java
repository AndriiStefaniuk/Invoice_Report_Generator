package stefaniuk.exceptions;

/**
 * thrown when the user submits a confirmation code that does not match the stored code
 */
public class InvalidVerificationCodeException extends RuntimeException {

    private final int attemptsLeft;

    public InvalidVerificationCodeException(String message, int attemptsLeft) {
        super(message);
        this.attemptsLeft = attemptsLeft;
    }

    public int getAttemptsLeft() {
        return attemptsLeft;
    }
}