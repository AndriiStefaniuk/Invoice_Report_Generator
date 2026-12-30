package stefaniuk;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class StartupCheckController {

    @GetMapping("/api/status")
    public String status() {
        return "Server is running";
    }
}