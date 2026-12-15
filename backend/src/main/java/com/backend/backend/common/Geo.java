package com.backend.backend.common;

import org.locationtech.jts.geom.*;

public class Geo {
    private static final double EARTH_RADIUS_KM = 6371;
    private static final GeometryFactory FACTORY = new GeometryFactory(new PrecisionModel(), 4326);

    private Geo() {}

    public static Point point(double lng, double lat) {
        return FACTORY.createPoint(new Coordinate(lng, lat));
    }

    public static Point blurred(double lng, double lat) {
        return point(Math.round(lng * 200) / 200.0, Math.round(lat * 200) / 200.0);
    }

    /** Distance on the surface of the earth (haversine), one decimal like in the SQL queries */
    public static double km(Point a, Point b) {
        double lat1 = Math.toRadians(a.getY()), lat2 = Math.toRadians(b.getY());
        double sinLat = Math.sin((lat2 - lat1) / 2);
        double sinLng = Math.sin(Math.toRadians(b.getX() - a.getX()) / 2);
        double h = sinLat * sinLat + Math.cos(lat1) * Math.cos(lat2) * sinLng * sinLng;
        return Math.round(2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h)) * 10) / 10.0;
    }
}
