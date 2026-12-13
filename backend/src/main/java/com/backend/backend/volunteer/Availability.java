package com.backend.backend.volunteer;

import jakarta.persistence.*;

@Embeddable
public record Availability(@Enumerated(EnumType.STRING) Weekday weekday, @Enumerated(EnumType.STRING) DayPart dayPart) {
    public enum Weekday { mo, tu, we, th, fr, sa, su }
    public enum DayPart { morning, afternoon, evening }
}
