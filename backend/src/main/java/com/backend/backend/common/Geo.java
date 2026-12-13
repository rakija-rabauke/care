package com.backend.backend.common;

import org.locationtech.jts.geom.*;

public class Geo {
    private static final GeometryFactory FACTORY = new GeometryFactory(new PrecisionModel(), 4326);

    private Geo() {}

    public static Point point(double lng, double lat) {
        return FACTORY.createPoint(new Coordinate(lng, lat));
    }

    public static Point blurred(double lng, double lat) {
        return point(Math.round(lng * 200) / 200.0, Math.round(lat * 200) / 200.0);
    }
}
