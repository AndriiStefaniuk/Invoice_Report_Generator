package stefaniuk.data;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

/**
 * container class containing the temporary pending token sent to client after sign-up
 */
@JsonIgnoreProperties(ignoreUnknown = true)
public class PendingTokenResponseDto {

    @JsonProperty("pending_token")
    private String pendingToken;

    public PendingTokenResponseDto(String pendingToken) {
        this.pendingToken = pendingToken;
    }

    public PendingTokenResponseDto() {}

    public String getPendingToken() {
        return pendingToken;
    }

    public void setPendingToken(String pendingToken) {
        this.pendingToken = pendingToken;
    }
}