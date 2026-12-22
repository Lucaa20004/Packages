package com.pletl.pack.route;

import com.pletl.pack.city.CityMatcher;
import com.pletl.pack.common.ApiException;
import com.pletl.pack.common.TextNormalizer;
import com.pletl.pack.parcel.ParcelRepository;
import com.pletl.pack.route.RouteDtos.CityInput;
import com.pletl.pack.route.RouteDtos.CityView;
import com.pletl.pack.route.RouteDtos.RouteRequest;
import com.pletl.pack.route.RouteDtos.RouteView;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Service
public class RouteService {

    static final int MAX_NAME = 100;
    static final int MIN_CITIES = 2;

    private final RouteRepository routes;
    private final ParcelRepository parcels;

    public RouteService(RouteRepository routes, ParcelRepository parcels) {
        this.routes = routes;
        this.parcels = parcels;
    }

    /** All routes by name; with a city search, only the routes that contain a matching city. */
    @Transactional(readOnly = true)
    public List<RouteView> list(String citySearch) {
        boolean searching = citySearch != null && !citySearch.isBlank();
        Counts counts = counts();
        List<RouteView> result = new ArrayList<>();
        for (Route route : routes.findAllWithCities()) {
            List<Long> matched = new ArrayList<>();
            if (searching) {
                for (RouteCity city : route.getCities()) {
                    if (CityMatcher.matches(city.getName(), citySearch)) {
                        matched.add(city.getId());
                    }
                }
                if (matched.isEmpty()) {
                    continue;
                }
            }
            result.add(toView(route, counts, matched));
        }
        return result;
    }

    @Transactional(readOnly = true)
    public RouteView get(Long id) {
        return toView(find(id), counts(), List.of());
    }

    @Transactional
    public RouteView create(RouteRequest request) {
        Clean clean = validate(request);
        if (routes.existsByNameIgnoreCase(clean.name)) {
            throw nameTaken();
        }
        for (CityInput city : request.cities()) {
            if (city.id() != null) {
                throw ApiException.badRequest("request.invalid", null);
            }
        }
        Route route = new Route(clean.name);
        for (int i = 0; i < clean.cityNames.size(); i++) {
            route.getCities().add(new RouteCity(route, clean.cityNames.get(i), i));
        }
        routes.saveAndFlush(route);
        return toView(route, counts(), List.of());
    }

    /**
     * Renames the route and replaces its city list. Cities sent with an id keep their identity
     * (packages stay linked, even if the city is renamed or moved). Cities left out are removed,
     * unless a package uses them.
     */
    @Transactional
    public RouteView update(Long id, RouteRequest request) {
        Route route = find(id);
        Clean clean = validate(request);
        if (routes.existsByNameIgnoreCaseAndIdNot(clean.name, id)) {
            throw nameTaken();
        }

        Map<Long, RouteCity> existing = new LinkedHashMap<>();
        route.getCities().forEach(c -> existing.put(c.getId(), c));

        Set<Long> kept = new HashSet<>();
        for (CityInput city : request.cities()) {
            if (city.id() != null && (!existing.containsKey(city.id()) || !kept.add(city.id()))) {
                throw ApiException.badRequest("request.invalid", null);
            }
        }
        for (RouteCity city : existing.values()) {
            if (!kept.contains(city.getId())) {
                long used = parcels.countUsingCity(city.getId());
                if (used > 0) {
                    throw ApiException.conflict("route.cityInUse",
                            Map.of("city", city.getName(), "count", used));
                }
            }
        }

        route.setName(clean.name);
        List<RouteCity> newList = new ArrayList<>();
        for (int i = 0; i < request.cities().size(); i++) {
            CityInput input = request.cities().get(i);
            String name = clean.cityNames.get(i);
            RouteCity city;
            if (input.id() != null) {
                city = existing.get(input.id());
                city.setName(name);
                city.setSortOrder(i);
            } else {
                city = new RouteCity(route, name, i);
            }
            newList.add(city);
        }
        route.getCities().clear();
        route.getCities().addAll(newList);
        routes.saveAndFlush(route);
        return toView(route, counts(), List.of());
    }

    @Transactional
    public void delete(Long id) {
        Route route = find(id);
        long used = parcels.countByRouteId(id);
        if (used > 0) {
            throw ApiException.conflict("route.inUse", Map.of("route", route.getName(), "count", used));
        }
        routes.delete(route);
    }

    private Route find(Long id) {
        return routes.findWithCities(id).orElseThrow(() -> ApiException.notFound("route.notFound"));
    }

    private static ApiException nameTaken() {
        return new ApiException(org.springframework.http.HttpStatus.CONFLICT, "validation", null,
                Map.of("name", "route.nameTaken"));
    }

    private record Clean(String name, List<String> cityNames) {
    }

    private Clean validate(RouteRequest request) {
        if (request == null) {
            throw ApiException.badRequest("request.invalid", null);
        }
        Map<String, String> fieldErrors = new LinkedHashMap<>();
        String name = request.name() == null ? "" : request.name().strip().replaceAll("\\s+", " ");
        if (name.isEmpty()) {
            fieldErrors.put("name", "route.nameRequired");
        } else if (name.length() > MAX_NAME) {
            fieldErrors.put("name", "route.nameTooLong");
        }

        List<CityInput> cities = request.cities() == null ? List.of() : request.cities();
        List<String> cityNames = new ArrayList<>();
        Set<String> seen = new HashSet<>();
        String duplicate = null;
        boolean blank = false;
        boolean tooLong = false;
        for (CityInput city : cities) {
            if (city == null) {
                throw ApiException.badRequest("request.invalid", null);
            }
            String cityName = city.name() == null ? "" : city.name().strip().replaceAll("\\s+", " ");
            if (cityName.isEmpty()) {
                blank = true;
            } else if (cityName.length() > MAX_NAME) {
                tooLong = true;
            } else if (!seen.add(TextNormalizer.normalize(cityName)) && duplicate == null) {
                duplicate = cityName;
            }
            cityNames.add(cityName);
        }
        if (blank) {
            fieldErrors.put("cities", "route.cityNameRequired");
        } else if (tooLong) {
            fieldErrors.put("cities", "route.cityNameTooLong");
        } else if (cities.size() < MIN_CITIES) {
            fieldErrors.put("cities", "route.tooFewCities");
        } else if (duplicate != null) {
            throw new ApiException(org.springframework.http.HttpStatus.BAD_REQUEST, "validation",
                    Map.of("city", duplicate), Map.of("cities", "route.duplicateCity"));
        }
        if (!fieldErrors.isEmpty()) {
            throw ApiException.invalidFields(fieldErrors);
        }
        return new Clean(name, cityNames);
    }

    private record Counts(Map<Long, Long> perRoute, Map<Long, Long> perCity) {
    }

    private Counts counts() {
        Map<Long, Long> perRoute = new HashMap<>();
        for (Object[] row : parcels.countPerRoute()) {
            perRoute.put((Long) row[0], (Long) row[1]);
        }
        Map<Long, Long> perCity = new HashMap<>();
        for (Object[] row : parcels.countPerFromCity()) {
            perCity.merge((Long) row[0], (Long) row[1], Long::sum);
        }
        for (Object[] row : parcels.countPerToCity()) {
            perCity.merge((Long) row[0], (Long) row[1], Long::sum);
        }
        return new Counts(perRoute, perCity);
    }

    private static RouteView toView(Route route, Counts counts, List<Long> matched) {
        List<CityView> cities = route.getCities().stream()
                .map(c -> new CityView(c.getId(), c.getName(), counts.perCity.getOrDefault(c.getId(), 0L)))
                .toList();
        return new RouteView(route.getId(), route.getName(), route.isSample(), cities,
                counts.perRoute.getOrDefault(route.getId(), 0L), matched);
    }
}
