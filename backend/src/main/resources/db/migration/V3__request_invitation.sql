CREATE TABLE request_invitation
(
    request_id   bigint NOT NULL REFERENCES help_request ON DELETE CASCADE,
    volunteer_id bigint NOT NULL REFERENCES volunteer_profile ON DELETE CASCADE,
    PRIMARY KEY (request_id, volunteer_id)
);
