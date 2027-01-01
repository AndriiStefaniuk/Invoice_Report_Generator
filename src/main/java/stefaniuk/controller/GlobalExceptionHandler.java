package stefaniuk.controller;

import com.fasterxml.jackson.core.JsonProcessingException;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import stefaniuk.data.ErrorResponseDto;
import stefaniuk.exceptions.*;


/**
 * handles all exceptions that arias after RequestHandler methods
 */
@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<ErrorResponseDto> handleIllegalArgumentException(){
        // illegal arguments/wrong data/ corrupted data
        return null;
    }

    @ExceptionHandler(JsonProcessingException.class)
    public ResponseEntity<ErrorResponseDto> handleJsonProcessingException(){
        // JSON format is invalid
        return null;
    }

    @ExceptionHandler(UserAlreadyExistsException.class)
    public ResponseEntity<ErrorResponseDto> handleUserAlreadyExistsException(){
        // user already exists (while sign up)
        return null;
    }

    @ExceptionHandler(EmailDeliveryException.class)
    public ResponseEntity<ErrorResponseDto> handleEmailDeliveryException(){
        // could not send the email
        return null;
    }

    @ExceptionHandler(VerificationCodeCooldownException.class)
    public ResponseEntity<ErrorResponseDto> handleVerificationCodeCooldownException(){
        // cooldown is active
        return null;
    }

    @ExceptionHandler(TokenExpiredException.class)
    public ResponseEntity<ErrorResponseDto> handleTokenExpiredException(){
        // token is expired
        return null;
    }

    @ExceptionHandler(ReportNotFoundException.class)
    public ResponseEntity<ErrorResponseDto> handleReportNotFoundException(){
        // report not found in db
        return null;
    }

    @ExceptionHandler(ReportOverlapException.class)
    public ResponseEntity<ErrorResponseDto> handleReportOverlapException(){
        // report period collides with existing report
        return null;
    }

    @ExceptionHandler(UserNotFoundException.class)
    public ResponseEntity<ErrorResponseDto> handleUserNotFoundException(){
        // no such user found
        return null;
    }

    @ExceptionHandler(InvalidVerificationCodeException.class)
    public ResponseEntity<ErrorResponseDto> handleInvalidVerificationCodeException(){
        // verification code does not match
        return null;
    }

    @ExceptionHandler(VerificationAttemptsExceededException.class)
    public ResponseEntity<ErrorResponseDto> handleVerificationAttemptsExceededException(){
        // no more attempts to enter valid code
        return null;
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ErrorResponseDto> handleException(){
        // other types of exceptions (server is currently unavailable, please try again later)
        return null;
    }

}
