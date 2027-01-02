package stefaniuk;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import stefaniuk.exceptions.UserNotFoundException;
import stefaniuk.exceptions.VerificationAttemptsExceededException;

@RestController
public class StartupCheckController {

    @GetMapping("/api/status")
    public ResponseEntity<String> status() {
        throw new UserNotFoundException("");
//        return ResponseEntity.status(200).body("Server is running, yo");
    }
}