package stefaniuk.controller;

import com.fasterxml.jackson.core.JsonProcessingException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import stefaniuk.data.ApiErrorCode;
import stefaniuk.data.ErrorResponseDto;
import stefaniuk.exceptions.*;


/**
 * handles all exceptions that arise after RequestHandler methods
 */
@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);


    /**
     * Handles IllegalArgumentException by sending the error status response
     * @return ResponseEntity with status 400 (Bad request) containing ErrorResponseDto object
     */
    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<ErrorResponseDto> handleIllegalArgumentException(){
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(new ErrorResponseDto(ApiErrorCode.INVALID_ARGUMENT));
    }


    /**
     * Handles JsonProcessingException by sending the error status response
     * @return ResponseEntity with status 400 (Bad request) containing ErrorResponseDto object
     */
    @ExceptionHandler(JsonProcessingException.class)
    public ResponseEntity<ErrorResponseDto> handleJsonProcessingException(){
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(new ErrorResponseDto(ApiErrorCode.INVALID_JSON));
    }


    /**
     * Handles UserAlreadyExistsException by sending the error status response
     * @return ResponseEntity with status 409 (Conflict) containing ErrorResponseDto object
     */
    @ExceptionHandler(UserAlreadyExistsException.class)
    public ResponseEntity<ErrorResponseDto> handleUserAlreadyExistsException(){
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(new ErrorResponseDto(ApiErrorCode.USER_ALREADY_EXISTS));
    }


    /**
     * Handles EmailDeliveryException by sending the error status response
     * @return ResponseEntity with status 502 (Bad gateway) containing ErrorResponseDto object
     */
    @ExceptionHandler(EmailDeliveryException.class)
    public ResponseEntity<ErrorResponseDto> handleEmailDeliveryException(){
        return ResponseEntity.status(HttpStatus.BAD_GATEWAY)
                .body(new ErrorResponseDto(ApiErrorCode.FAILED_EMAIL_DELIVERY));
    }


    /**
     * Handles VerificationCodeCooldownException by sending the error status response
     * @return ResponseEntity with status 429 (Too many requests) containing ErrorResponseDto object
     */
    @ExceptionHandler(VerificationCodeCooldownException.class)
    public ResponseEntity<ErrorResponseDto> handleVerificationCodeCooldownException(){
        return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                .body(new ErrorResponseDto(ApiErrorCode.COOLDOWN_ACTIVE));
    }


    /**
     * Handles TokenExpiredException by sending the error status response
     * @return ResponseEntity with status 401 (Unauthorized) containing ErrorResponseDto object
     */
    @ExceptionHandler(TokenExpiredException.class)
    public ResponseEntity<ErrorResponseDto> handleTokenExpiredException(){
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .body(new ErrorResponseDto(ApiErrorCode.TOKEN_EXPIRED));
    }


    /**
     * Handles ReportNotFoundException by sending the error status response
     * @return ResponseEntity with status 404 (Not found) containing ErrorResponseDto object
     */
    @ExceptionHandler(ReportNotFoundException.class)
    public ResponseEntity<ErrorResponseDto> handleReportNotFoundException(){
        return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(new ErrorResponseDto(ApiErrorCode.REPORT_NOT_FOUND));
    }


    /**
     * Handles ReportOverlapException by sending the error status response
     * @return ResponseEntity with status 409 (Conflict) containing ErrorResponseDto object
     */
    @ExceptionHandler(ReportOverlapException.class)
    public ResponseEntity<ErrorResponseDto> handleReportOverlapException(){
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(new ErrorResponseDto(ApiErrorCode.REPORT_OVERLAP));
    }


    /**
     * Handles UserNotFoundException by sending the error status response
     * @return ResponseEntity with status 404 (Not found) containing ErrorResponseDto object
     */
    @ExceptionHandler(UserNotFoundException.class)
    public ResponseEntity<ErrorResponseDto> handleUserNotFoundException(){
        return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(new ErrorResponseDto(ApiErrorCode.USER_NOT_FOUND));
    }


    /**
     * Handles InvalidVerificationCodeException by sending the error status response
     * @param e InvalidVerificationCodeException object containing attempts left
     * @return ResponseEntity with status 401 (Unauthorized) containing ErrorResponseDto object
     */
    @ExceptionHandler(InvalidVerificationCodeException.class)
    public ResponseEntity<ErrorResponseDto> handleInvalidVerificationCodeException(InvalidVerificationCodeException e){
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .body(new ErrorResponseDto(ApiErrorCode.INVALID_CODE, e.getAttemptsLeft()));
    }


    /**
     * Handles VerificationAttemptsExceededException by sending the error status response
     * @return ResponseEntity with status 429 (Too many requests) containing ErrorResponseDto object
     */
    @ExceptionHandler(VerificationAttemptsExceededException.class)
    public ResponseEntity<ErrorResponseDto> handleVerificationAttemptsExceededException(){
        return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                .body(new ErrorResponseDto(ApiErrorCode.NO_MORE_ATTEMPTS));
    }


    /**
     * Handles HttpMessageNotReadableException when the request body is missing or malformed JSON
     * @param e HttpMessageNotReadableException thrown by Spring when reading the HTTP request body fails
     * @return ResponseEntity with status 400 (Bad request) containing ErrorResponseDto object
     */
    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ErrorResponseDto> handleHttpMessageNotReadableException(HttpMessageNotReadableException e){
        log.warn("Unreadable or missing HTTP request body: {}", e.getMessage());
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(new ErrorResponseDto(ApiErrorCode.INVALID_JSON));
    }


    /**
     * Handles IllegalStateException by sending the error status response
     * @return ResponseEntity with status 500 (Internal Server Error) containing ErrorResponseDto object
     */
    @ExceptionHandler(IllegalStateException.class)
    public ResponseEntity<ErrorResponseDto> handleIllegalStateException(){
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(new ErrorResponseDto(ApiErrorCode.INTERNAL_ERROR));
    }

    /**
     * Handles all unexpected Exception instances by logging the error and sending a generic 500 response
     * @param e Exception object representing the unexpected error
     * @return ResponseEntity with status 500 (Internal server error) containing ErrorResponseDto object
     */
    @ExceptionHandler(Exception.class)
    public ResponseEntity<ErrorResponseDto> handleException(Exception e){
        log.error("Unhandled exception happened", e);
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(new ErrorResponseDto(ApiErrorCode.SOMETHING_WENT_WRONG));
    }

}
