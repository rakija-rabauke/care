-- Chat between one user and the C.A.R.E. team, admins share the team side.
CREATE TABLE support_message
(
    id        bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id   bigint      NOT NULL REFERENCES app_user ON DELETE CASCADE,
    from_team boolean     NOT NULL,
    text      text        NOT NULL,
    sent_at   timestamptz NOT NULL DEFAULT now(),
    read_at   timestamptz
);
CREATE INDEX support_message_user_idx ON support_message (user_id, id);
