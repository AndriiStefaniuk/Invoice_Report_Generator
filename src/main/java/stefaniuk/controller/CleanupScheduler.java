package stefaniuk.controller;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import stefaniuk.database.PendingRegistrationsTableManager;
import stefaniuk.database.TokenTableManager;

/**
 * Helper class that periodically removes expired tokens and pending registrations from the database
 */
@Component
public class CleanupScheduler {

    private final TokenTableManager tokenTableManager;
    private final PendingRegistrationsTableManager pendingRegistrationsTableManager;

    public CleanupScheduler(TokenTableManager tokenTableManager,
                            PendingRegistrationsTableManager pendingRegistrationsTableManager) {
        this.tokenTableManager = tokenTableManager;
        this.pendingRegistrationsTableManager = pendingRegistrationsTableManager;
    }

    /**
     * Deletes expired tokens and pending registration records every 12 hours
     */
    @Scheduled(fixedRate = 43200000) // 12 hours in millis
    public void cleanUpExpiredRecords() {
        tokenTableManager.cleanUpExpiredTokens();
        pendingRegistrationsTableManager.cleanUpExpiredPendingRegistrations();
    }
}
