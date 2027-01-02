package stefaniuk.controller;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.*;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import stefaniuk.data.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

/**
 * end point class used to handle incoming requests from user and redirect them to Service class (class executor)
 */
@RestController
@RequestMapping("/api")
public class RequestHandler {

    private final AppService appService;
    private final ObjectMapper objectMapper;


    public RequestHandler(AppService appService, ObjectMapper objectMapper) {
        this.appService = appService;
        this.objectMapper = objectMapper;
    }

    /**
     * redirects the request to initiate sign up and send a verification code to Service class
     * @param userDataJSON String object in JSON format containing UserRegistrationDto object
     * @return ResponseEntity with status 201 (Created) containing PendingTokenResponseDto
     */
    @PostMapping("/auth/sign-up")
    public ResponseEntity<PendingTokenResponseDto> signUp(@RequestBody String userDataJSON) throws JsonProcessingException {
        if (isInvalidString(userDataJSON)) {
            throw new IllegalArgumentException("Request body is empty or blank");
        }
        UserRegistrationDto userData = objectMapper.readValue(userDataJSON, UserRegistrationDto.class);
        String pendingToken = appService.signUp(userData);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(new PendingTokenResponseDto(pendingToken));
    }


    /**
     * redirects the request to verify code to Service class
x     * @param verificationJSON String object in JSON format containing pending_token and code
     * @return ResponseEntity with status 201 (Created) containing SignInResponseDto object
     */
    @PostMapping("/auth/verify-email")
    public ResponseEntity<SignInResponseDto> verifyEmail(@RequestBody String verificationJSON) throws JsonProcessingException {
        if (isInvalidString(verificationJSON)) {
            throw new IllegalArgumentException("Request body is empty or blank");
        }

        JsonNode rootNode = objectMapper.readTree(verificationJSON);

        String pendingToken = rootNode.path("pending_token").asText();
        String code = rootNode.path("code").asText();

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(appService.verifyEmailAndSignUp(pendingToken, code));
    }


    /**
     * redirects the request to resend a verification code email to Service class
     * @param pendingTokenJSON String object in JSON format containing pending_token
     * @return ResponseEntity with status 204 (No content)
     */
    @PostMapping("/auth/resend-code")
    public ResponseEntity<Void> resendVerificationCode(@RequestBody  String pendingTokenJSON) throws JsonProcessingException {
        if (isInvalidString(pendingTokenJSON)) {
            throw new IllegalArgumentException("Request body is empty or blank");
        }


        JsonNode rootNode = objectMapper.readTree(pendingTokenJSON);

        String pendingToken = rootNode.path("pending_token").asText();
        appService.resendVerificationCode(pendingToken);
        return ResponseEntity.status(HttpStatus.NO_CONTENT).body(null);
    }


    /**
     * redirects the request to sign in to Service class
     * @param signInDataJSON String object in JSON format containing SignInDto object
     * @return ResponseEntity with status 200 (Ok) containing SIgnInResponseDto object
     */
    @PostMapping("/auth/sign-in")
    public ResponseEntity<SignInResponseDto> signIn(@RequestBody String signInDataJSON) throws JsonProcessingException {
        if(isInvalidString(signInDataJSON)){
            throw new IllegalArgumentException("Request body is empty or blank");
        }

        SignInDto signInData = objectMapper.readValue(signInDataJSON, SignInDto.class);

        return ResponseEntity.status(HttpStatus.OK)
                .body(appService.signIn(signInData));
    }


    /**
     * redirects the request to update user settings
     * @param updatedUserDataJSON String object in JSON format containing user's token and
     *                            the UserRegistrationDto containing the updated user data
     * @return ResponseEntity with status 200 (Ok) containing UserSettingsResponseDto object
     */
    @PostMapping("/user/settings/update")
    public ResponseEntity<UserSettingsResponseDto> updateUserSettings(@RequestBody  String updatedUserDataJSON) throws JsonProcessingException {
        if(isInvalidString(updatedUserDataJSON)){
            throw new IllegalArgumentException("Request body is empty or blank");
        }

        JsonNode rootNode = objectMapper.readTree(updatedUserDataJSON);
        String token = rootNode.path("token").asText();
        JsonNode updatedUserSettingsNode = rootNode.path("updated_settings");
        if(!updatedUserSettingsNode.isObject()){
            throw new IllegalArgumentException("updated_settings must be a valid JSON object");
        }

        UserRegistrationDto updatedUserData = objectMapper.treeToValue(updatedUserSettingsNode, UserRegistrationDto.class);
        return ResponseEntity.status(HttpStatus.OK)
                .body(appService.updateUserSettings(token, updatedUserData));

    }


    /**
     * redirects the request to fetch the user settings for the authenticated user to Service class
     * @param tokenJSON String object in JSON format containing token value
     * @return ResponseEntity with status 200 (Ok) containing UserSettingsResponseDto object
     */
    @PostMapping("/user/settings")
    public ResponseEntity<UserSettingsResponseDto> getUserSettings(@RequestBody String tokenJSON) throws JsonProcessingException {
        if (isInvalidString(tokenJSON)) {
            throw new IllegalArgumentException("Request body is empty or blank");
        }

        JsonNode rootNode = objectMapper.readTree(tokenJSON);
        String token = rootNode.path("token").asText();
        return ResponseEntity.status(HttpStatus.OK)
                .body(appService.getUserSettings(token));
    }


    /**
     * redirects the request to save a new report to the Service class
     * @param reportDataJSON String object in JSON format containing token and IncomingReportDataDto
     * @return ResponseEntity with status 204 (No content)
     */
    @PostMapping("/report/save")
    public ResponseEntity<Void> saveReport(@RequestBody String reportDataJSON) throws JsonProcessingException {
        if(isInvalidString(reportDataJSON)){
            throw new IllegalArgumentException("Request body is empty or blank");
        }

        JsonNode rootNode = objectMapper.readTree(reportDataJSON);
        String token = rootNode.path("token").asText();
        JsonNode reportNode = rootNode.path("report_data");
        if(!reportNode.isObject()){
            throw new IllegalArgumentException("report_data must be a valid JSON object");
        }
        IncomingReportDataDto reportData = objectMapper.treeToValue(reportNode, IncomingReportDataDto.class);

        appService.saveReport(token, reportData);
        return ResponseEntity.status(HttpStatus.NO_CONTENT).body(null);
    }


    /**
     * redirects the request to generate an Excel report for an existing period to the Service class
     * @param incomingDataJSON String object in JSON format containing token and the start date of the report
     * @return ResponseEntity with status 200 (Ok), Excel Content-Type and attachment Content-Disposition headers,
     *         containing the generated Excel report (.xlsx) byte array
     */
    @PostMapping("/report/generate")
    public ResponseEntity<byte[]> generateReport(@RequestBody String incomingDataJSON) throws JsonProcessingException {
        if (isInvalidString(incomingDataJSON)) {
            throw new IllegalArgumentException("Request body is empty or blank");
        }

        JsonNode rootNode = objectMapper.readTree(incomingDataJSON);
        String token = rootNode.path("token").asText();
        LocalDate periodStartDate = objectMapper.convertValue(
                rootNode.path("report_start_date"), LocalDate.class);

        byte[] reportBytes = appService.generateReport(token, periodStartDate);
        String filename = "report_" + periodStartDate + ".xlsx";

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.parseMediaType(
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")); // official MIME type for .xlsx files
        headers.setContentDisposition(ContentDisposition.attachment().filename(filename).build());

        return ResponseEntity.status(HttpStatus.OK)
                .headers(headers)
                .body(reportBytes);
    }


    /**
     * redirects the request to update an existing report to the Service class
     * @param updatedReportJSON String object in JSON format containing token, initial date,
     *                          and updated report in IncomingReportDataDto object
     * @return ResponseEntity with status 204 (No content)
     */
    @PostMapping("/report/update")
    public ResponseEntity<Void> updateReport(@RequestBody String updatedReportJSON) throws JsonProcessingException {
        if(isInvalidString(updatedReportJSON)){
            throw new IllegalArgumentException("Request body is empty or blank");
        }

        JsonNode rootNode = objectMapper.readTree(updatedReportJSON);
        String token = rootNode.path("token").asText();

        LocalDate initialDate = objectMapper.convertValue(
                rootNode.path("initial_start_date"), LocalDate.class);

        JsonNode reportNode = rootNode.path("updated_report_data");

        if(!reportNode.isObject()){
            throw new IllegalArgumentException("updated_report_data must be a valid JSON object");
        }

        IncomingReportDataDto updatedData = objectMapper.treeToValue(reportNode, IncomingReportDataDto.class);

        appService.updateReport(token, initialDate, updatedData);
        return ResponseEntity.status(HttpStatus.NO_CONTENT).body(null);
    }


    /**
     * redirects the request to delete an existing report to the Service class
     * @param incomingDataJSON String object in JSON format containing token and the start date of report to delete
     * @return ResponseEntity with status 204 (No content)
     */
    @PostMapping("/report/delete")
    public ResponseEntity<Void> deleteReport(@RequestBody String incomingDataJSON) throws JsonProcessingException {
        if(isInvalidString(incomingDataJSON)){
            throw new IllegalArgumentException("Request body is empty or blank");
        }

        JsonNode rootNode = objectMapper.readTree(incomingDataJSON);
        String token = rootNode.path("token").asText();
        LocalDate periodStartDate = objectMapper.convertValue(
                rootNode.path("report_start_date"), LocalDate.class);

        appService.deleteReport(token, periodStartDate);
        return ResponseEntity.status(HttpStatus.NO_CONTENT).body(null);
    }


    /**
     * redirects the request to fetch all stored reports for the user to Service class
     *
     * @param tokenJSON String object in JSON format containing token value
     * @return ResponseEntity with status 200 (Ok) containing List of OutgoingReportDataDto objects
     *         representing all reports stored in the database for specific user
     */
    @PostMapping("/report/get-all")
    public ResponseEntity<List<OutgoingReportDataDto>> getAllReportList(@RequestBody String tokenJSON) throws JsonProcessingException {
        if(isInvalidString(tokenJSON)){
            throw new IllegalArgumentException("Request body is empty or blank");
        }

        JsonNode rootNode = objectMapper.readTree(tokenJSON);
        String token = rootNode.path("token").asText();

        return ResponseEntity.status(HttpStatus.OK).body(appService.getAllReportList(token));
    }


    /**
     * checks if string is null or blank
     * @param string String object to validate
     * @return true if string is null or blank, false otherwise
     */
    private boolean isInvalidString(String string){
        return string == null || string.isBlank();
    }
}
