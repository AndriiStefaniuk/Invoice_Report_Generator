package stefaniuk.exceptions;

public class VerificationCodeCooldownException extends RuntimeException {
    public VerificationCodeCooldownException(String message) {
        super(message);
    }
}
