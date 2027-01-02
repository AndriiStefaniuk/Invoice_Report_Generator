package stefaniuk.security;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.encrypt.Encryptors;
import org.springframework.security.crypto.encrypt.TextEncryptor;

/**
 * Helper class providing the Bean for text fields encoder
 */
@Configuration
public class TextEncryptorConfig {

    @Bean
    public TextEncryptor textEncryptor(
            @Value("${app.crypto.secret}") String secret,
            @Value("${app.crypto.salt}") String salt) {
        return Encryptors.text(secret, salt);
    }
}
