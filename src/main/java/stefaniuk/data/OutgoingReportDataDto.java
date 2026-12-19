package stefaniuk.data;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.time.LocalDate;
import java.util.List;

/**
 - container class containing report data being sent to client
 */
@JsonIgnoreProperties(ignoreUnknown = true)
public class OutgoingReportDataDto {

    @JsonProperty("sites")
    private List<SiteWorkDto> sites;

    @JsonProperty("period_start_date")
    private LocalDate periodStartDate;

    @JsonProperty("period_end_date")
    private LocalDate periodEndDate;

    @JsonProperty("first_week_hours")
    private double firstWeekHours;

    @JsonProperty("second_week_hours")
    private double secondWeekHours;

    @JsonProperty("total_amount")
    private String totalAmount;

    public OutgoingReportDataDto(List<SiteWorkDto> sites, LocalDate periodStartDate,
                                 LocalDate periodEndDate, double firstWeekHours,
                                 double secondWeekHours, String totalAmount) {
        this.sites = sites;
        this.periodStartDate = periodStartDate;
        this.periodEndDate = periodEndDate;
        this.firstWeekHours = firstWeekHours;
        this.secondWeekHours = secondWeekHours;
        this.totalAmount = totalAmount;
    }

    public OutgoingReportDataDto() {}

    public List<SiteWorkDto> getSites() { return sites; }

    public void setSites(List<SiteWorkDto> sites) { this.sites = sites; }

    public LocalDate getPeriodStartDate() {
        return periodStartDate;
    }

    public void setPeriodStartDate(LocalDate periodStartDate) {
        this.periodStartDate = periodStartDate;
    }

    public LocalDate getPeriodEndDate() {
        return periodEndDate;
    }

    public void setPeriodEndDate(LocalDate periodEndDate) {
        this.periodEndDate = periodEndDate;
    }

    public double getFirstWeekHours() {
        return firstWeekHours;
    }

    public void setFirstWeekHours(double firstWeekHours) {
        this.firstWeekHours = firstWeekHours;
    }

    public double getSecondWeekHours() {
        return secondWeekHours;
    }

    public void setSecondWeekHours(double secondWeekHours) {
        this.secondWeekHours = secondWeekHours;
    }

    public String getTotalAmount() { return totalAmount; }

    public void setTotalAmount(String totalAmount) { this.totalAmount = totalAmount; }
}