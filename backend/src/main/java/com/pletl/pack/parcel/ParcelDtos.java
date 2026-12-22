package com.pletl.pack.parcel;

import java.time.Instant;
import java.util.List;

/** JSON shapes for /api/packages. */
public final class ParcelDtos {

    private ParcelDtos() {
    }

    /**
     * Price and weight are strings exactly as typed ("12,50" or "12.50"); the backend reads them.
     * Weight may be null or empty.
     */
    public record ParcelRequest(String customerName, String phone, Long routeId, Long fromCityId,
                                Long toCityId, String price, String weightKg) {
    }

    /** Price and weight are decimal strings with a dot, e.g. "12.50", to avoid floating point. */
    public record ParcelView(Long id, String code, String customerName, String phone,
                             Long routeId, String routeName, Long fromCityId, String fromCity,
                             Long toCityId, String toCity, String price, String weightKg,
                             Instant createdAt, boolean sample) {
    }

    /** total: how many packages match in all; items may be cut to the requested limit. */
    public record ParcelList(List<ParcelView> items, int total) {
    }
}
