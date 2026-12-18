package stefaniuk.data;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.util.List;

/**
 * Data transfer object representing a single work site and the list of tasks performed there.
 * Used inside report DTOs to serialize and deserialize site-specific work entries.
 */
@JsonIgnoreProperties(ignoreUnknown = true)
public class SiteWorkDto {

    @JsonProperty("site_address")
    private String siteAddress;

    @JsonProperty("work_done")
    private List<String> workDone;

    public SiteWorkDto() {}

    public SiteWorkDto(String siteAddress, List<String> workDone) {
        this.siteAddress = siteAddress;
        this.workDone = workDone;
    }

    public String getSiteAddress() { return siteAddress; }
    public void setSiteAddress(String siteAddress) { this.siteAddress = siteAddress; }

    public List<String> getWorkDone() { return workDone; }
    public void setWorkDone(List<String> workDone) { this.workDone = workDone; }
}