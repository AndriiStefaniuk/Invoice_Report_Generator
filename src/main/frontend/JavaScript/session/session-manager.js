const USER_SETTINGS_KEY = "user_settings";
const PAST_REPORTS_KEY = "past_reports";
const EDITING_REPORT_KEY = "editing_report";

/**
 * Manages client side session state stored in sessionStorage
 * Handles reading, caching, and clearing user settings and past reports
 */
export class SessionManager {

    /**
     * Seeds sessionStorage with temporary dummy data if keys are missing
     * TODO: Temporary
     */
    static initDummyData() {
        if (!sessionStorage.getItem(USER_SETTINGS_KEY)) {
            const dummySettings = {
                "username": "andrii.admin",
                "full_name": "Andrii Petrenko",
                "phone_number": "416-555-0199",
                "home_address": "4200 University Ave, Unit 12|Mississauga, ON L5L 1C6",
                "hst_number": "123456789RT0001",
                "hourly_rate": 45.0
            };
            SessionManager.setUserSettings(dummySettings);
        }

        if (!sessionStorage.getItem(PAST_REPORTS_KEY)) {
            const dummyReports = [
                {
                    "sites": [
                        {
                            "site_address": "100 King St W, Toronto",
                            "work_done": ["Drywall installation", "Taping and mudding"]
                        },
                        {
                            "site_address": "250 Yonge St, Toronto",
                            "work_done": ["Framing"]
                        }
                    ],
                    "period_start_date": "2026-11-30",
                    "period_end_date": "2026-12-13",
                    "first_week_hours": 40.0,
                    "second_week_hours": 38.5,
                    "total_amount": "3991.73"
                },
                {
                    "sites": [
                        {
                            "site_address": "100 King St W, Toronto",
                            "work_done": ["Sanding", "Priming"]
                        }
                    ],
                    "period_start_date": "2026-11-16",
                    "period_end_date": "2026-11-29",
                    "first_week_hours": 36.0,
                    "second_week_hours": 40.0,
                    "total_amount": "3864.60"
                }
            ];
            SessionManager.setPastReports(dummyReports);
        }
    }


    /**
     * Returns user settings object from sessionStorage
     * Returns null if missing or if stored JSON is invalid/corrupted
     * @returns {Object|null} User settings matching the server DTO, or null
     */
    static getUserSettings() {
        try {
            const raw = sessionStorage.getItem(USER_SETTINGS_KEY);
            if (!raw) {
                // TODO: Request user settings from server via API module,
                // store them with setUserSettings(), and return the result.
                return null;
            }
            const parsed = JSON.parse(raw);
            return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : null;
        } catch {
            return null;
        }
    }


    /**
     * Saves user settings object into sessionStorage as JSON
     * Ignores input if it is not a plain object
     * @param {Object} settings User settings object matching the server DTO
     */
    static setUserSettings(settings) {
        if (!settings || typeof settings !== "object" || Array.isArray(settings)) {
            return;
        }
        sessionStorage.setItem(USER_SETTINGS_KEY, JSON.stringify(settings));
    }


    /**
     * Returns the list of past report objects from sessionStorage
     * Returns an empty array if missing or if stored JSON is corrupted
     * @returns {Array<Object>} Array of OutgoingReportDataDto objects
     */
    static getPastReports() {
        try {
            const raw = sessionStorage.getItem(PAST_REPORTS_KEY);
            if (!raw) {
                // TODO: Request past reports from server via API module,
                // store them with setPastReports(), and return the result.
                return [];
            }
            const parsed = JSON.parse(raw);
            return Array.isArray(parsed) ? parsed : [];
        } catch {
            return [];
        }
    }


    /**
     * Saves the list of past report objects into sessionStorage as JSON
     * Ignores input if it is not an array
     * @param {Array<Object>} reports Array of OutgoingReportDataDto objects
     */
    static setPastReports(reports) {
        if (!Array.isArray(reports)) {
            return;
        }
        sessionStorage.setItem(PAST_REPORTS_KEY, JSON.stringify(reports));
    }


    /**
     * Clears cached user settings and past reports from sessionStorage
     */
    static clearSession() {
        sessionStorage.removeItem(USER_SETTINGS_KEY);
        sessionStorage.removeItem(PAST_REPORTS_KEY);
    }

    /**
     * Returns the report object currently being edited
     * Returns null if missing or if stored JSON is invalid
     * @returns {Object|null} report object being edited, or null
     */
    static getEditingReport() {
        try {
            const raw = sessionStorage.getItem(EDITING_REPORT_KEY);
            if (!raw) {
                return null;
            }
            const parsed = JSON.parse(raw);
            return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : null;
        } catch {
            return null;
        }
    }


    /**
     * Saves the report object currently being edited as JSON
     * Ignores if input is not a plain object
     * @param {Object} report report object matching the server's OutgoingReportDataDto
     */
    static setEditingReport(report) {
        if (!report || typeof report !== "object" || Array.isArray(report)) {
            return;
        }
        sessionStorage.setItem(EDITING_REPORT_KEY, JSON.stringify(report));
    }


    /**
     * Removes cached past reports from sessionStorage.
     */
    static clearPastReports() {
        sessionStorage.removeItem(PAST_REPORTS_KEY);
    }

    /**
     * Removes the editing report entry from sessionStorage
     */
    static clearEditingReport() {
        sessionStorage.removeItem(EDITING_REPORT_KEY);
    }
}

// TODO: Temporary
SessionManager.initDummyData();