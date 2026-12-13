CREATE TABLE app_user
(
    id             bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    email          varchar(255) NOT NULL,
    password_hash  varchar(255) NOT NULL,
    role           varchar(20)  NOT NULL CHECK (role IN ('relative', 'volunteer', 'self', 'organisation')),
    full_name      varchar(255) NOT NULL,
    phone          varchar(40),
    created_at     timestamptz  NOT NULL DEFAULT now(),
    email_reminder boolean      NOT NULL DEFAULT true,
    sms_reminder   boolean      NOT NULL DEFAULT true,
    email_messages boolean      NOT NULL DEFAULT false
);
CREATE UNIQUE INDEX app_user_email_key ON app_user (lower(email));

CREATE TABLE cared_person
(
    id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id    bigint UNIQUE REFERENCES app_user,
    name       varchar(120)           NOT NULL,
    address    varchar(255)           NOT NULL,
    district   varchar(80)            NOT NULL,
    area       geography(Point, 4326) NOT NULL,
    created_at timestamptz            NOT NULL DEFAULT now()
);

CREATE TABLE caregiver
(
    cared_person_id bigint      NOT NULL REFERENCES cared_person ON DELETE CASCADE,
    user_id         bigint      NOT NULL REFERENCES app_user ON DELETE CASCADE,
    relation        varchar(20) NOT NULL CHECK (relation IN
                                                ('mother', 'father', 'partner', 'grandparent', 'neighbour', 'other')),
    PRIMARY KEY (cared_person_id, user_id)
);
CREATE INDEX caregiver_user_idx ON caregiver (user_id);

CREATE TABLE volunteer_profile
(
    user_id               bigint PRIMARY KEY REFERENCES app_user ON DELETE CASCADE,
    description           text                   NOT NULL DEFAULT '',
    district              varchar(80)            NOT NULL,
    location              geography(Point, 4326) NOT NULL,
    id_checked_at         timestamptz,
    police_checked_at     timestamptz,
    training_completed_at timestamptz
);
CREATE INDEX volunteer_profile_location_idx ON volunteer_profile USING gist (location);

CREATE TABLE volunteer_help_type
(
    user_id   bigint      NOT NULL REFERENCES volunteer_profile ON DELETE CASCADE,
    help_type varchar(20) NOT NULL CHECK (help_type IN ('company', 'escort', 'everyday')),
    PRIMARY KEY (user_id, help_type)
);

CREATE TABLE volunteer_availability
(
    user_id  bigint      NOT NULL REFERENCES volunteer_profile ON DELETE CASCADE,
    weekday  varchar(2)  NOT NULL CHECK (weekday IN ('mo', 'tu', 'we', 'th', 'fr', 'sa', 'su')),
    day_part varchar(10) NOT NULL CHECK (day_part IN ('morning', 'afternoon', 'evening')),
    PRIMARY KEY (user_id, weekday, day_part)
);

CREATE TABLE help_request
(
    id              bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    cared_person_id bigint       NOT NULL REFERENCES cared_person,
    created_by      bigint       NOT NULL REFERENCES app_user,
    volunteer_id    bigint REFERENCES volunteer_profile,
    type            varchar(20)  NOT NULL CHECK (type IN ('company', 'escort', 'everyday')),
    title           varchar(150) NOT NULL,
    note            text         NOT NULL DEFAULT '',
    destination     varchar(255),
    starts_at       timestamptz  NOT NULL,
    ends_at         timestamptz  NOT NULL,
    status          varchar(20)  NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'confirmed', 'cancelled')),
    created_at      timestamptz  NOT NULL DEFAULT now(),
    updated_at      timestamptz,
    CHECK (ends_at > starts_at),
    CHECK (type <> 'escort' OR destination IS NOT NULL),
    CHECK (status <> 'open' OR volunteer_id IS NULL),
    CHECK (status <> 'confirmed' OR volunteer_id IS NOT NULL)
);
CREATE INDEX help_request_open_idx ON help_request (starts_at) WHERE status = 'open';
CREATE INDEX help_request_person_idx ON help_request (cared_person_id, starts_at);
CREATE INDEX help_request_volunteer_idx ON help_request (volunteer_id, starts_at);
