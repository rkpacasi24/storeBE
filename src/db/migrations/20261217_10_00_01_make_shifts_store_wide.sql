-- One open shift in the whole store instead of one per user: open_marker is 1 only
-- while a shift is open, and its unique key lets a single one exist, even with two
-- opens at the same time. user_id stays as who opened it; closed_by is who closed it.
-- previous_balance keeps what was counted at the last close when this one opened,
-- so a different initial balance shows how much it changed.
ALTER TABLE shifts
    DROP INDEX uq_shifts_open_user,
    DROP COLUMN open_user_id,
    ADD COLUMN previous_balance JSON NULL AFTER initial_balance,
    ADD COLUMN closed_by INT NULL AFTER end_datetime,
    ADD COLUMN open_marker TINYINT AS (IF(status = 'OPEN', 1, NULL)) PERSISTENT,
    ADD UNIQUE KEY uq_shifts_single_open (open_marker),
    ADD CONSTRAINT fk_shifts_closed_by FOREIGN KEY (closed_by) REFERENCES users(id);
