package stefaniuk.controller;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.*;
import org.springframework.web.bind.annotation.*;
import stefaniuk.data.*;
import stefaniuk.exceptions.*;

import java.time.LocalDate;
import java.util.List;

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
     * @return String object representing the temporary pending token for email verification
     */
    @PostMapping("/auth/sign-up")
    public String signUp(@RequestBody String userDataJSON){
        if(isValidString(userDataJSON)){
            return null;
        }
        try {
            UserRegistrationDto userData = objectMapper.readValue(userDataJSON, UserRegistrationDto.class);
            return appService.signUp(userData);

        } catch (JsonProcessingException e) {
            // TODO: notify client that the JSON format is invalid (HTTP 400)
            throw new RuntimeException(e);
        } catch (UserAlreadyExistsException e){
            // TODO: notify front end that user already exists
            throw new RuntimeException(e);
        } catch (IllegalArgumentException e){
            // TODO: notify userData probably contains invalid (probably empty or null) fields
            throw new RuntimeException(e);
        } catch (EmailDeliveryException e) {
            // TODO: notify client that verification email failed to send and to check the address / retry
            throw new RuntimeException(e);
        } catch (Exception e) {
            // TODO: notify client "Server is currently unavailable, please try again later" (HTTP 500)
            throw new RuntimeException(e);
        }
    }


    /**
x     * @param verificationJSON String object in JSON format containing pending_token and code
     * @return SignInResponseDto object representing the auth token and user settings after successful sign up
     */
    @PostMapping("/auth/verify-email")
    public SignInResponseDto verifyEmail(@RequestBody String verificationJSON){
        if (isValidString(verificationJSON)) {
            return null;
        }
        try {
            JsonNode rootNode = objectMapper.readTree(verificationJSON);
            if (!rootNode.hasNonNull("pending_token") || !rootNode.hasNonNull("code")) {
                return null;
            }

            JsonNode tokenNode = rootNode.get("pending_token");
            JsonNode codeNode = rootNode.get("code");
            if (!tokenNode.isTextual() || !codeNode.isTextual()) {
                return null;
            }

            String pendingToken = tokenNode.asText();
            String code = codeNode.asText();

            return appService.verifyEmailAndSignUp(pendingToken, code);

        } catch (JsonProcessingException e) {
            // TODO: notify client that the JSON format is invalid (HTTP 400)
            throw new RuntimeException(e);
        } catch (UserAlreadyExistsException e){
            // TODO: notify front end that user already exists (taken during the 5-minute window)
            throw new RuntimeException(e);
        } catch (TokenExpiredException e){
            // TODO: notify client that the pending registration or code expired
            throw new RuntimeException(e);
        } catch (InvalidVerificationCodeException e) {
            // TODO: notify client that code is wrong and pass e.getAttemptsLeft()
            throw new RuntimeException(e);
        } catch (VerificationAttemptsExceededException e) {
            // TODO: notify client that max attempts were reached and they must sign up again
            throw new RuntimeException(e);
        } catch (IllegalArgumentException e) {
            // TODO: notify client that inputs are missing or pending registration was not found
            throw new RuntimeException(e);
        } catch (Exception e) {
            // TODO: notify client "Server is currently unavailable, please try again later" (HTTP 500)
            throw new RuntimeException(e);
        }
    }


    /**
     * redirects the request to resend a verification code email to Service class
     * @param pendingTokenJSON String object in JSON format containing pending_token
     * @return boolean representing whether the resend operation was successful or not
     */
    @PostMapping("/auth/resend-code")
    public boolean resendVerificationCode(@RequestBody  String pendingTokenJSON) {
        if (isValidString(pendingTokenJSON)) {
            return false;
        }

        try {
            JsonNode rootNode = objectMapper.readTree(pendingTokenJSON);
            if (!rootNode.hasNonNull("pending_token") || !rootNode.get("pending_token").isTextual()) {
                return false;
            }

            String pendingToken = rootNode.get("pending_token").asText();
            appService.resendVerificationCode(pendingToken);
            return true;

        } catch (JsonProcessingException e) {
            // TODO: notify client that the JSON format is invalid (HTTP 400)
            throw new RuntimeException(e);
        } catch (VerificationCodeCooldownException e) {
            // TODO: notify client to wait before requesting another code (HTTP 429 Too Many Requests)
            throw new RuntimeException(e);
        } catch (IllegalArgumentException e) {
            // TODO: notify client that pending token is invalid or registration was not found (HTTP 400/404)
            throw new RuntimeException(e);
        } catch (EmailDeliveryException e) {
            // TODO: notify client that verification email failed to send and to retry
            throw new RuntimeException(e);
        } catch (Exception e) {
            // TODO: notify client "Server is currently unavailable, please try again later" (HTTP 500)
            throw new RuntimeException(e);
        }
    }


    /**
     * redirects the request to sign in to Service class
     * @param signInDataJSON String object in JSON format containing SignInDto object
     * @return SignInResponseDto object representing the token (generated for the user) and user settings
     */
    @PostMapping("/auth/sign-in")
    public SignInResponseDto signIn(@RequestBody String signInDataJSON){
        if(isValidString(signInDataJSON)){
            return null;
        }
        try {
            SignInDto signInData = objectMapper.readValue(signInDataJSON, SignInDto.class);
            return appService.signIn(signInData);
            //TODO: display the main page to user

        } catch (JsonProcessingException e) {
            // TODO: notify client that the JSON format is invalid (HTTP 400)
            throw new RuntimeException(e);
        } catch(IllegalArgumentException e){
            // TODO notify that typed either username or password is invalid on client side
            throw new RuntimeException(e);
        } catch (UserNotFoundException e){
            // TODO suggest to sign up first
            throw new RuntimeException(e);
        } catch (Exception e) {
            // TODO: notify client "Server is currently unavailable, please try again later" (HTTP 500)
            throw new RuntimeException(e);
        }
    }


    /**
     * redirects the request to update user settings
     * @param updatedUserDataJSON String object in JSON format containing user's token and
     *                            the UserRegistrationDto containing the updated user data
     */
    @PostMapping("/user/settings/update")
    public UserSettingsResponseDto updateUserSettings(@RequestBody  String updatedUserDataJSON){
        if(isValidString(updatedUserDataJSON)){
            return null;
        }

        String token;
        UserRegistrationDto updatedUserData;

        // get the token and the UserRegistrationDto objects
        try {
            JsonNode rootNode = objectMapper.readTree(updatedUserDataJSON);
            token = rootNode.path("token").asText();

            JsonNode updatedUserSettingsNode = rootNode.get("updated_settings");
            updatedUserData = objectMapper.treeToValue(updatedUserSettingsNode, UserRegistrationDto.class);

        } catch (JsonProcessingException e) {
            // TODO: notify client that the JSON format is invalid (HTTP 400)
            throw new RuntimeException(e);
        }

        // update the data in the database
        try {
            // TODO send updated the settings to client
            return appService.updateUserSettings(token, updatedUserData);

        } catch(TokenExpiredException e){
            // TODO suggest to sign in again
            throw new RuntimeException(e);
        } catch(IllegalArgumentException e){
            //TODO display the pop up that failed to update settings
            throw new RuntimeException(e);
        } catch (Exception e) {
            // TODO: notify client "Server is currently unavailable, please try again later" (HTTP 500)
            throw new RuntimeException(e);
        }
    }


    /**
     * redirects the request to fetch the user settings for the authenticated user to Service class
     * @param tokenJSON String object in JSON format containing token value
     * @return UserSettingsResponseDto object representing the user settings, or null if input is invalid
     */
    @PostMapping("/user/settings")
    public UserSettingsResponseDto getUserSettings(@RequestBody String tokenJSON) {
        if (isValidString(tokenJSON)) {
            return null;
        }

        try {
            JsonNode rootNode = objectMapper.readTree(tokenJSON);
            String token = rootNode.path("token").asText();

            return appService.getUserSettings(token);

        } catch (JsonProcessingException e) {
            // TODO: notify client that the JSON format is invalid (HTTP 400)
            throw new RuntimeException(e);
        } catch (TokenExpiredException e) {
            // TODO: suggest to sign in again
            throw new RuntimeException(e);
        } catch (IllegalArgumentException e) {
            // TODO: notify client that token is invalid (HTTP 400)
            throw new RuntimeException(e);
        } catch (Exception e) {
            // TODO: notify client "Server is currently unavailable, please try again later" (HTTP 500)
            throw new RuntimeException(e);
        }
    }

    /**
     * redirects the request to save a new report to the Service class
     * @param reportDataJSON String object in JSON format containing token and IncomingReportDataDto
     * @return Boolean object representing whether the saving operation was successful or not
     */
    @PostMapping("/report/save")
    public boolean saveReport(@RequestBody String reportDataJSON){
        if(isValidString(reportDataJSON)){
            return false;
        }

        try {
            JsonNode rootNode = objectMapper.readTree(reportDataJSON);
            String token = rootNode.path("token").asText();
            JsonNode reportNode = rootNode.get("report_data");
            IncomingReportDataDto reportData = objectMapper.treeToValue(reportNode, IncomingReportDataDto.class);

            appService.saveReport(token, reportData);
            return true;

        } catch (JsonProcessingException e) {
            // TODO: notify client that the JSON format is invalid (HTTP 400)
            throw new RuntimeException(e);
        } catch (TokenExpiredException e) {
            // TODO suggest to sign in again
            throw new RuntimeException(e);
        } catch (ReportOverlapException e) {
            // TODO notify client that chosen period overlaps with existing reports
            throw new RuntimeException(e);
        } catch (IllegalArgumentException e) {
            // TODO display generic error that saving report failed
            throw new RuntimeException(e);
        } catch (Exception e) {
            // TODO: notify client "Server is currently unavailable, please try again later" (HTTP 500)
            throw new RuntimeException(e);
        }
    }


    /**
     * redirects the request to generate an Excel report for an existing period to the Service class
     * @param incomingDataJSON String object in JSON format containing token and the start date of the report
     * @return byte array containing the generated Excel report (.xlsx), or null if incoming JSON string is invalid
     */
    @PostMapping("/report/generate")
    public byte[] generateReport(@RequestBody String incomingDataJSON) {
        if (isValidString(incomingDataJSON)) {
            return null;
        }

        try {
            JsonNode rootNode = objectMapper.readTree(incomingDataJSON);
            String token = rootNode.path("token").asText();
            LocalDate periodStartDate = objectMapper.convertValue(rootNode.path("report_start_date"), LocalDate.class);

            return appService.generateReport(token, periodStartDate);

        } catch (JsonProcessingException e) {
            // TODO: notify client that the JSON format is invalid (HTTP 400)
            throw new RuntimeException(e);
        } catch (TokenExpiredException e) {
            // TODO suggest to sign in again
            throw new RuntimeException(e);
        } catch (ReportNotFoundException e) {
            // TODO: notify client that no report exists for the given period (HTTP 404)
            throw new RuntimeException(e);
        } catch (IllegalArgumentException e) {
            // TODO: notify client that inputs are invalid (HTTP 400)
            throw new RuntimeException(e);
        } catch (Exception e) {
            // TODO: notify client "Server is currently unavailable, please try again later" (HTTP 500)
            throw new RuntimeException(e);
        }
    }


    /**
     * redirects the request to update an existing report to the Service class
     * @param updatedReportJSON String object in JSON format containing token, initial date,
     *                          and updated report in IncomingReportDataDto object
     * @return boolean representing whether the updating operation was successful or not
     */
    @PostMapping("/report/update")
    public boolean updateReport(@RequestBody String updatedReportJSON){
        if(isValidString(updatedReportJSON)){
            return false;
        }

        try {
            JsonNode rootNode = objectMapper.readTree(updatedReportJSON);
            String token = rootNode.path("token").asText();
            LocalDate initialDate = objectMapper.convertValue(rootNode.path("initial_start_date"), LocalDate.class);
            JsonNode reportNode = rootNode.get("updated_report_data");
            IncomingReportDataDto updatedData = objectMapper.treeToValue(reportNode, IncomingReportDataDto.class);

            appService.updateReport(token, initialDate, updatedData);

            return true;

        } catch (JsonProcessingException e) {
            // TODO: notify client that the JSON format is invalid (HTTP 400)
            throw new RuntimeException(e);
        } catch (TokenExpiredException e) {
            // TODO suggest to sign in again
            throw new RuntimeException(e);
        } catch (IllegalArgumentException e) {
            // TODO display pop up that failed to update report
            throw new RuntimeException(e);
        } catch (Exception e) {
            // TODO: notify client "Server is currently unavailable, please try again later" (HTTP 500)
            throw new RuntimeException(e);
        }
    }


    /**
     * redirects the request to delete an existing report to the Service class
     * @param incomingDataJSON String object in JSON format containing token and the start date of report to delete
     * @return boolean representing whether the deletion operation was successful or not
     */
    @PostMapping("/report/delete")
    public boolean deleteReport(@RequestBody String incomingDataJSON){
        if(isValidString(incomingDataJSON)){
            return false;
        }

        try{
            JsonNode rootNode = objectMapper.readTree(incomingDataJSON);
            String token = rootNode.path("token").asText();
            LocalDate periodStartDate = objectMapper.convertValue(rootNode.path("report_start_date"), LocalDate.class);

            appService.deleteReport(token, periodStartDate);
            return true;

        } catch (JsonProcessingException e) {
            // TODO: notify client that the JSON format is invalid (HTTP 400)
            throw new RuntimeException(e);
        } catch (TokenExpiredException e){
            // TODO suggest to sign in again
            throw new RuntimeException(e);
        } catch (IllegalArgumentException e) {
            // TODO display pop up that failed to delete report
            throw new RuntimeException(e);
        } catch (Exception e) {
            // TODO: notify client "Server is currently unavailable, please try again later" (HTTP 500)
            throw new RuntimeException(e);
        }
    }

    /**
     * redirects the request to fetch all stored reports for the user to Service class
     *
     * @param tokenJSON String object in JSON format containing token value
     * @return List of OutgoingReportDataDto objects representing all reports stored in the database for specific user
     */
    @PostMapping("/report/get-all")
    public List<OutgoingReportDataDto> getAllReportList(@RequestBody String tokenJSON){
        if(isValidString(tokenJSON)){
            return null;
        }

        try {
            JsonNode rootNode = objectMapper.readTree(tokenJSON);
            String token = rootNode.path("token").asText();

            // TODO return the list off all reports as JSON
            return appService.getAllReportList(token);

        } catch (JsonProcessingException e) {
            // TODO: notify client that the JSON format is invalid (HTTP 400)
            throw new RuntimeException(e);
        } catch (TokenExpiredException e){
            // TODO suggest to sign in again
            throw new RuntimeException(e);
        } catch (Exception e) {
            // TODO: notify client "Server is currently unavailable, please try again later" (HTTP 500)
            throw new RuntimeException(e);
        }
    }

    /**
     * checks if string is not null and not blank
     * @param string String object to validate
     * @return true if string is not null and not blank
     */
    private boolean isValidString(String string){
        return string == null || string.isBlank();
    }
}
