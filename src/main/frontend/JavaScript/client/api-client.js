const BASE_URL = ""; // TODO

/**
 * Handles building request payloads, sending requests to the server,
 * and returning normalized response/error objects
 */
export class ApiClient {

    /**
     * Initiates user sign up and triggers a verification email
     * Matches RequestHandler.signUp(UserRegistrationDto)
     * @param {Object} userData Validated user registration data
     * @returns {Promise<{ok: boolean, data: string|null, error: string|null, status: number}>}
     */
    static async signUp(userData) {
        const payload = {
            username: userData.username,
            password: userData.password,
            phone_number: userData.phone_number,
            full_name: userData.full_name,
            home_address: userData.home_address,
            hst_number: userData.hst_number,
            hourly_rate: userData.hourly_rate
        };
        return await ApiClient._sendRequest("TODO", "POST", payload);
    }


    /**
     * Verifies the 6-character email confirmation code to complete registration
     * Matches RequestHandler.verifyEmail({ pending_token, code })
     * @param {string} pendingToken Temporary 32-character pending token
     * @param {string} code 6-character verification code entered by the user
     * @returns {Promise<{ok: boolean, data: Object|null, error: string|null, status: number}>}
     */
    static async verifyEmail(pendingToken, code) {
        const payload = {
            pending_token: pendingToken,
            code: code
        };
        return await ApiClient._sendRequest("TODO", "POST", payload);
    }


    /**
     * Requests a new verification code email for an existing pending registration
     * Matches RequestHandler.resendVerificationCode({ pending_token })
     * @param {string} pendingToken Temporary 32-character pending token
     * @returns {Promise<Object>} Result object containing { ok, data, error, status }
     */
    static async resendVerificationCode(pendingToken) {
        const payload = {
            pending_token: pendingToken
        };
        return await ApiClient._sendRequest("TODO", "POST", payload);
    }

    /**
     * Signs in an existing user
     * Matches RequestHandler.signIn(SignInDto)
     * @param {string} username User email/username
     * @param {string} password User password
     * @returns {Promise<{ok: boolean, data: Object|null, error: string|null, status: number}>}
     */
    static async signIn(username, password) {
        const payload = {
            username: username,
            password: password
        };
        return await ApiClient._sendRequest("TODO", "POST", payload);
    }


    /**
     * Updates user profile settings on the server
     * Matches RequestHandler.updateUserSettings({ token, updated_settings })
     * @param {string} token Active 32-character auth token
     * @param {Object} updatedUserData Validated UserRegistrationDto fields
     * @returns {Promise<{ok: boolean, data: Object|null, error: string|null, status: number}>}
     */
    static async updateUserSettings(token, updatedUserData) {
        const payload = {
            token: token,
            updated_settings: {
                username: updatedUserData.username,
                password: updatedUserData.password,
                phone_number: updatedUserData.phone_number,
                full_name: updatedUserData.full_name,
                home_address: updatedUserData.home_address,
                hst_number: updatedUserData.hst_number,
                hourly_rate: updatedUserData.hourly_rate
            }
        };
        return await ApiClient._sendRequest("TODO", "PUT", payload);
    }


    /**
     * Fetches the authenticated user's settings from the server
     * Matches RequestHandler.getUserSettings({ token })
     * @param {string} token Active 32-character auth token
     * @returns {Promise<Object>} Result object containing { ok, data, error, status }
     */
    static async getUserSettings(token) {
        const payload = {
            token: token
        };
        return await ApiClient._sendRequest("TODO", "POST", payload);
    }


    /**
     * Saves a new two-week report on the server
     * Matches RequestHandler.saveReport({ token, report_data })
     * @param {string} token Active 32-character auth token
     * @param {Object} reportData Validated IncomingReportDataDto fields
     * @returns {Promise<{ok: boolean, data: boolean|null, error: string|null, status: number}>}
     */
    static async saveReport(token, reportData) {
        const payload = {
            token: token,
            report_data: ApiClient._buildReportPayload(reportData)
        };
        return await ApiClient._sendRequest("TODO", "POST", payload);
    }


    /**
     * Updates an existing two-week report on the server
     * Matches RequestHandler.updateReport({ token, initial_start_date, updated_report_data })
     * @param {string} token Active 32-character auth token
     * @param {string} initialStartDate Original Monday start date (YYYY-MM-DD)
     * @param {Object} updatedReportData Validated IncomingReportDataDto fields
     * @returns {Promise<{ok: boolean, data: boolean|null, error: string|null, status: number}>}
     */
    static async updateReport(token, initialStartDate, updatedReportData) {
        const payload = {
            token: token,
            initial_start_date: initialStartDate,
            updated_report_data: ApiClient._buildReportPayload(updatedReportData)
        };
        return await ApiClient._sendRequest("TODO", "PUT", payload);
    }


    /**
     * Deletes an existing report on the server
     * Matches RequestHandler.deleteReport({ token, report_start_date })
     * @param {string} token Active 32-character auth token
     * @param {string} reportStartDate Start date of the report to delete (YYYY-MM-DD)
     * @returns {Promise<{ok: boolean, data: boolean|null, error: string|null, status: number}>}
     */
    static async deleteReport(token, reportStartDate) {
        const payload = {
            token: token,
            report_start_date: reportStartDate
        };
        return await ApiClient._sendRequest("TODO", "DELETE", payload);
    }


    /**
     * Requests generation of a report for an existing period
     * Matches RequestHandler.generateReport({ token, report_start_date })
     * @param {string} token Active 32-character auth token
     * @param {string} reportStartDate Start date of the report to generate (YYYY-MM-DD)
     * @returns {Promise<{ok: boolean, data: any|null, error: string|null, status: number}>}
     */
    static async generateReport(token, reportStartDate) {
        const payload = {
            token: token,
            report_start_date: reportStartDate
        };
        return await ApiClient._sendRequest("TODO", "POST", payload);
    }


    /**
     * Fetches all stored reports for the authenticated user
     * Matches RequestHandler.getAllReportList({ token })
     * @param {string} token Active 32-character auth token
     * @returns {Promise<{ok: boolean, data: Array<Object>|null, error: string|null, status: number}>}
     */
    static async getAllReportList(token) {
        const payload = {
            token: token
        };
        return await ApiClient._sendRequest("TODO", "POST", payload);
    }


    /**
     * Builds the IncomingReportDataDto payload matching the server keys
     * @param {Object} reportData Validated report object from the UI
     * @returns {Object} Plain object formatted for the server
     */
    static _buildReportPayload(reportData) {
        const sites = [];

        if (reportData.sites) {
            for (const site of reportData.sites) {
                const site = {
                    site_address: site.site_address,
                    work_done: site.work_done
                };
                sites.push(site);
            }
        }

        return {
            sites: sites,
            period_start_date: reportData.period_start_date,
            first_week_hours: reportData.first_week_hours,
            second_week_hours: reportData.second_week_hours
        };
    }


    /**
     * Sends a JSON HTTP request and returns a consistent result object
     * Never throws on network or HTTP errors so callers can check response.ok
     * @param {string} endpoint API path appended to BASE_URL
     * @param {string} httpMethod HTTP method ("POST", "PUT", "DELETE"...)
     * @param {Object} payload Request body object to serialize as JSON
     * @returns {Promise<{ok: boolean, data: any|null, error: string|null, status: number}>}
     */
    static async _sendRequest(endpoint, httpMethod, payload) {
        try {
            const response = await fetch(`${BASE_URL}${endpoint}`, {
                method: httpMethod,
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(payload)
            });

            // handle empty responses safely
            const text = await response.text();
            let parsedBody = null;
            if (text) {
                try {
                    parsedBody = JSON.parse(text);
                } catch {
                    parsedBody = text;
                }
            }

            if (!response.ok) {
                let errorMessage = "Request failed";

                if (parsedBody && typeof parsedBody === "object" && parsedBody.error) {
                    errorMessage = parsedBody.error;
                } else if (typeof parsedBody === "string" && parsedBody.trim()) {
                    errorMessage = parsedBody;
                }

                return {
                    ok: false,
                    data: null,
                    error: errorMessage,
                    status: response.status
                };
            }

            return {
                ok: true,
                data: parsedBody,
                error: null,
                status: response.status
            };
        } catch {
            return {
                ok: false,
                data: null,
                error: "Unable to reach the server. Please try again later.",
                status: 0
            };
        }
    }
}