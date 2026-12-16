package com.backend.backend.person;

import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import org.locationtech.jts.geom.Point;
import java.time.Instant;

@Entity
@Table(name = "cared_person")
public class CaredPerson {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    private Long userId;
    private String name;
    private String address;
    private String district;
    @JdbcTypeCode(SqlTypes.GEOGRAPHY) private Point area;
    private Instant createdAt = Instant.now();

    protected CaredPerson() {}
    public CaredPerson(String name, String address, String district, Point area) {
        this.name = name;
        this.address = address;
        this.district = district;
        this.area = area;
    }

    public Long getId() {
        return id;
    }

    public Long getUserId() {
        return userId;
    }

    public void connect(Long userId) {
        this.userId = userId;
    }

    public String getName() {
        return name;
    }

    public String getAddress() {
        return address;
    }

    public String getDistrict() {
        return district;
    }

    public Point getArea() {
        return area;
    }
}
