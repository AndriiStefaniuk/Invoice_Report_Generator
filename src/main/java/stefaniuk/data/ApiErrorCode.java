package stefaniuk.data;

/**
 * Helper class storing the standardized errors server may send to client
 */
public enum ApiErrorCode {
    INVALID_ARGUMENT,
    INVALID_JSON,
    USER_ALREADY_EXISTS,
    FAILED_EMAIL_DELIVERY,
    COOLDOWN_ACTIVE,
    TOKEN_EXPIRED,
    REPORT_NOT_FOUND,
    REPORT_OVERLAP,
    USER_NOT_FOUND,
    INVALID_CODE,
    NO_MORE_ATTEMPTS,
    SOMETHING_WENT_WRONG,
    INTERNAL_ERROR
}