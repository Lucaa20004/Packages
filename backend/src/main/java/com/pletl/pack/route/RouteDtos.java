package com.pletl.pack.route;

import java.util.List;

/** JSON shapes for /api/routes. */
public final class RouteDtos {

    private RouteDtos() {
    }

    /** A city in a create/update request. id is null for a new city, set for an existing one. */
    public record CityInput(Long id, String name) {
    }

    public record RouteRequest(String name, List<CityInput> cities) {
    }

    /** packageCount: how many packages start or end in this city. */
    public record CityView(Long id, String name, long packageCount) {
    }

    /** matchedCityIds: the cities that matched the ?city= search, for highlighting. */
    public record RouteView(Long id, String name, boolean sample, List<CityView> cities,
                            long packageCount, List<Long> matchedCityIds) {
    }
}
