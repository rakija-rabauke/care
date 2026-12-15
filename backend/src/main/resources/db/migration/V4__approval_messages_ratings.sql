ALTER TABLE app_user DROP CONSTRAINT app_user_role_check;
ALTER TABLE app_user ADD CONSTRAINT app_user_role_check
    CHECK (role IN ('relative', 'volunteer', 'self', 'organisation', 'admin'));
ALTER TABLE app_user ADD COLUMN blocked boolean NOT NULL DEFAULT false;

CREATE TABLE message
(
    id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    sender_id    bigint      NOT NULL REFERENCES app_user ON DELETE CASCADE,
    recipient_id bigint      NOT NULL REFERENCES app_user ON DELETE CASCADE,
    text         text        NOT NULL,
    sent_at      timestamptz NOT NULL DEFAULT now(),
    read_at      timestamptz
);
CREATE INDEX message_sender_idx ON message (sender_id, sent_at);
CREATE INDEX message_recipient_idx ON message (recipient_id, sent_at);

-- from the family about the volunteer
CREATE TABLE rating
(
    request_id bigint PRIMARY KEY REFERENCES help_request ON DELETE CASCADE,
    created_by bigint      NOT NULL REFERENCES app_user,
    stars      int         NOT NULL CHECK (stars BETWEEN 1 AND 5),
    comment    text        NOT NULL DEFAULT '',
    is_public  boolean     NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE rating_good
(
    request_id bigint      NOT NULL REFERENCES rating ON DELETE CASCADE,
    good       varchar(20) NOT NULL CHECK (good IN ('punctual', 'friendly', 'patient', 'informed', 'listened')),
    PRIMARY KEY (request_id, good)
);

-- from the volunteer for the family
CREATE TABLE visit_report
(
    request_id bigint PRIMARY KEY REFERENCES help_request ON DELETE CASCADE,
    took_place boolean     NOT NULL,
    stars      int         NOT NULL CHECK (stars BETWEEN 1 AND 5),
    mood       varchar(10) CHECK (mood IN ('good', 'mixed', 'bad')),
    food       varchar(10) CHECK (food IN ('enough', 'little', 'nothing')),
    comment    text        NOT NULL DEFAULT '',
    created_at timestamptz NOT NULL DEFAULT now()
);
