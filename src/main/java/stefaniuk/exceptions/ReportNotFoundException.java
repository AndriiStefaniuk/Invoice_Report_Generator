package stefaniuk.exceptions;

/**
 * thrown when no report exists in the database for the requested user and period
 */
public class ReportNotFoundException extends RuntimeException {

    public ReportNotFoundException(String message) {
        super(message);
    }
}