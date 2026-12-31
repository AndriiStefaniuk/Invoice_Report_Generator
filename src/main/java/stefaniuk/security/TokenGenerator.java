package stefaniuk.security;

import org.springframework.stereotype.Component;

import java.util.UUID;

@Component
public class TokenGenerator {
    /**
     * Generates a  random alphanumeric string 32 characters long
     */
    public String generateToken() {
        // generates a 32-character unique string (letters and numbers)
        return UUID.randomUUID().toString().replace("-", "");
    }
}
