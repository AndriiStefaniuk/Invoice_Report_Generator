const USER_SETTINGS_KEY = "user_settings";
const PAST_REPORTS_KEY = "past_reports";
const EDITING_REPORT_KEY = "editing_report";
const PENDING_TOKEN_KEY = "pending_token";
const PENDING_EMAIL_KEY = "pending_email";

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
        if (!sessionStorage.getItem(PENDING_TOKEN_KEY)) {
            SessionManager.setPendingToken("a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6");
        }

        if (!sessionStorage.getItem(PENDING_EMAIL_KEY)) {
            SessionManager.setPendingEmail("andrii.admin@example.com");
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
     * Returns the temporary pending registration token
     * @returns {string|null} The 32-char pending token, or null if missing
     */
    static getPendingToken() {
        const token = sessionStorage.getItem(PENDING_TOKEN_KEY);
        return token && token.trim() ? token.trim() : null;
    }

    /**
     * Saves the temporary pending registration token
     * Ignores non-string or blank values
     * @param {string} token Pending token returned by signUp() in server
     */
    static setPendingToken(token) {
        if (typeof token !== "string" || !token.trim()) {
            return;
        }
        sessionStorage.setItem(PENDING_TOKEN_KEY, token.trim());
    }


    /**
     * Removes the pending registration token
     */
    static clearPendingToken() {
        sessionStorage.removeItem(PENDING_TOKEN_KEY);
    }


    /**
     * Returns the email address waiting for verification
     * @returns {string|null} Email string, or null if missing
     */
    static getPendingEmail() {
        const email = sessionStorage.getItem(PENDING_EMAIL_KEY);
        return email && email.trim() ? email.trim() : null;
    }


    /**
     * Saves the email address waiting for verification
     * Ignores non-string or blank values
     * @param {string} email User's email address
     */
    static setPendingEmail(email) {
        if (typeof email !== "string" || !email.trim()) {
            return;
        }
        sessionStorage.setItem(PENDING_EMAIL_KEY, email.trim());
    }


    /**
     * Removes the pending verification email
     */
    static clearPendingEmail() {
        sessionStorage.removeItem(PENDING_EMAIL_KEY);
    }

    /**
     * Clears both pending token and pending email (after verification completes or expires)
     */
    static clearPendingVerification() {
        SessionManager.clearPendingToken();
        SessionManager.clearPendingEmail();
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
        SessionManager.clearPendingVerification();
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