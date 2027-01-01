package stefaniuk.data;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;

/**
 * container class containing error key being sent to client
 */
public class ErrorResponseDto {

    @JsonProperty("error_code")
    private ApiErrorCode errorCode;

    @JsonProperty("attempts_left")
    @JsonInclude(JsonInclude.Include.NON_NULL)
    private Integer attemptsLeft; // not always applicable



    public ErrorResponseDto(ApiErrorCode errorCode, int attemptsLeft) {
        this.errorCode = errorCode;
        this.attemptsLeft = attemptsLeft;
    }

    public ErrorResponseDto(ApiErrorCode errorCode) {
        this.errorCode = errorCode;
        this.attemptsLeft = null;
    }

    public ErrorResponseDto() {}


    public ApiErrorCode getErrorCode() {
        return errorCode;
    }

    public void setErrorCode(ApiErrorCode errorCode) {
        this.errorCode = errorCode;
    }

    public Integer getAttemptsLeft() {
        return attemptsLeft;
    }

    public void setAttemptsLeft(Integer attemptsLeft) {
        this.attemptsLeft = attemptsLeft;
    }
}
