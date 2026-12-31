package stefaniuk.security;

import org.springframework.stereotype.Component;

import java.security.SecureRandom;

/**
 * helper class designed to generate the random, 6-digit alphanumeric confirmation code
 */
@Component
public class VerificationCodeGenerator {

    private final String ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private final SecureRandom secureRandom = new SecureRandom();


    /**
     * Returns the random 6-digit alphanumeric code in upper case
     * @return String 6-digit long alphanumeric code
     */
    public String generateConfirmationCode(){
        StringBuilder result = new StringBuilder();

        for(int i = 0; i < 6; i ++) {
            int index = secureRandom.nextInt(ALPHABET.length());
            result.append(ALPHABET.charAt(index));
        }
        return result.toString();
    }
}
