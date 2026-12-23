package stefaniuk.data;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

/**
 * container class representing user data when creating new account
 * Does not contain any optional or static fields (matters for InputValidator)
 */
@JsonIgnoreProperties(ignoreUnknown = true)
public class UserRegistrationDto {

    @JsonProperty("username")
    private String userName;
    // stores the email as a username

    @JsonProperty("password")
    private String password;

    @JsonProperty("phone_number")
    private String phoneNumber;

    @JsonProperty("full_name")
    private String fullName;

    @JsonProperty("home_address")
    private String homeAddress;
    // Example "4200 University Ave, Unit 12|Mississauga, ON L5L 1C6"
    // Note: use "|" to separate the address.
    // Address is broken down into Street Level and Locality Level in report

    @JsonProperty("hst_number")
    private String hstNumber;

    @JsonProperty("hourly_rate")
    private double hourlyRate;

    public UserRegistrationDto(String userName, String password, String phoneNumber,  String fullName, String homeAddress, String hstNumber, double hourlyRate) {
        this.userName = userName;
        this.password = password;
        this.phoneNumber = phoneNumber;
        this.fullName = fullName;
        this.homeAddress = homeAddress;
        this.hstNumber = hstNumber;
        this.hourlyRate = hourlyRate;
    }

    public UserRegistrationDto() {}

    public String getUserName() {
        return userName;
    }

    public void setUserName(String userName) {
        this.userName = userName;
    }

    public String getPassword() {
        return password;
    }

    public void setPassword(String password) {
        this.password = password;
    }

    public String getFullName() {
        return fullName;
    }

    public void setFullName(String fullName) {
        this.fullName = fullName;
    }

    public String getHomeAddress() {
        return homeAddress;
    }

    public void setHomeAddress(String homeAddress) {
        this.homeAddress = homeAddress;
    }

    public String getHstNumber() {
        return hstNumber;
    }

    public void setHstNumber(String hstNumber) {
        this.hstNumber = hstNumber;
    }

    public double getHourlyRate() {
        return hourlyRate;
    }

    public void setHourlyRate(double hourlyRate) {
        this.hourlyRate = hourlyRate;
    }

    public String getPhoneNumber() { return phoneNumber; }

    public void setPhoneNumber(String phoneNumber) { this.phoneNumber = phoneNumber; }
}
