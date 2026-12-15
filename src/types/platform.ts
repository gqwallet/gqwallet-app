/**
 * Calendar sync types (FR-016).
 *
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */

/** Link between the user and Google Calendar. */
export interface CalendarLink {
  /** Link identifier. */
  id: string;
  /** Active or revoked. */
  status: 'ACTIVE' | 'REVOKED';
  /** Last successful synchronization (ISO instant). */
  lastSyncedAt: string | null;
}
