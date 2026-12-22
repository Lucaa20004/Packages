package com.pletl.pack.parcel;

import com.pletl.pack.city.CityMatcher;
import com.pletl.pack.common.ApiException;
import com.pletl.pack.common.DecimalInput;
import com.pletl.pack.common.DecimalInput.InvalidAmountException;
import com.pletl.pack.common.PhoneInput;
import com.pletl.pack.common.TextNormalizer;
import com.pletl.pack.parcel.ParcelDtos.ParcelList;
import com.pletl.pack.parcel.ParcelDtos.ParcelRequest;
import com.pletl.pack.parcel.ParcelDtos.ParcelView;
import com.pletl.pack.route.Route;
import com.pletl.pack.route.RouteCity;
import com.pletl.pack.route.RouteRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class ParcelService {

    private static final Logger log = LoggerFactory.getLogger(ParcelService.class);

    static final int MAX_CODE_ATTEMPTS = 5;
    static final int MAX_NAME = 120;
    static final BigDecimal MAX_PRICE = new BigDecimal("100000000"); // fits NUMERIC(10,2)
    static final BigDecimal MAX_WEIGHT = new BigDecimal("1000000");  // fits NUMERIC(8,2)

    private final ParcelRepository parcels;
    private final RouteRepository routes;
    private final CodeGenerator codes;
    private final TransactionTemplate tx;

    public ParcelService(ParcelRepository parcels, RouteRepository routes, CodeGenerator codes,
                         PlatformTransactionManager transactionManager) {
        this.parcels = parcels;
        this.routes = routes;
        this.codes = codes;
        this.tx = new TransactionTemplate(transactionManager);
    }

    /**
     * Newest first. The search text matches the code, customer name, phone number or from/to
     * city (any language, see CityMatcher).
     */
    @Transactional(readOnly = true)
    public ParcelList search(String query, Long routeId, int limit) {
        List<Parcel> all = routeId == null ? parcels.findAllNewestFirst() : parcels.findByRouteNewestFirst(routeId);
        String q = query == null ? "" : query.strip();
        List<Parcel> matching = q.isEmpty() ? all : all.stream().filter(p -> matches(p, q)).toList();
        List<ParcelView> items = matching.stream().limit(Math.max(1, limit)).map(ParcelService::toView).toList();
        return new ParcelList(items, matching.size());
    }

    static boolean matches(Parcel p, String query) {
        String compactCode = query.replaceAll("[\\s-]", "").toUpperCase();
        if (compactCode.length() >= 3 && p.getCode().contains(compactCode)) {
            return true;
        }
        String q = TextNormalizer.normalize(query);
        if (!q.isEmpty() && TextNormalizer.normalize(p.getCustomerName()).contains(q)) {
            return true;
        }
        String digits = TextNormalizer.digitsOnly(query).replaceFirst("^0+", "");
        if (digits.length() >= 3 && TextNormalizer.digitsOnly(p.getPhone()).contains(digits)) {
            return true;
        }
        return CityMatcher.matches(p.getFromCity().getName(), query)
                || CityMatcher.matches(p.getToCity().getName(), query);
    }

    @Transactional(readOnly = true)
    public ParcelView get(Long id) {
        return toView(find(id));
    }

    /**
     * Creates the package with a fresh random code. The database enforces that codes are unique;
     * if a new code happens to collide with an existing one, another code is tried.
     */
    public ParcelView create(ParcelRequest request) {
        for (int attempt = 1; attempt <= MAX_CODE_ATTEMPTS; attempt++) {
            String code = codes.next();
            try {
                return tx.execute(status -> {
                    Parcel parcel = new Parcel(code);
                    apply(parcel, request);
                    parcels.saveAndFlush(parcel);
                    return toView(parcel);
                });
            } catch (DataIntegrityViolationException e) {
                if (!Boolean.TRUE.equals(tx.execute(status -> parcels.existsByCode(code)))) {
                    throw e;
                }
                log.warn("Package code {} already exists, trying another (attempt {})", code, attempt);
            }
        }
        throw new IllegalStateException("Could not generate a unique package code");
    }

    /** Changes everything except the code and the created date. */
    @Transactional
    public ParcelView update(Long id, ParcelRequest request) {
        Parcel parcel = find(id);
        apply(parcel, request);
        parcels.saveAndFlush(parcel);
        return toView(parcel);
    }

    @Transactional
    public void delete(Long id) {
        parcels.delete(find(id));
    }

    private Parcel find(Long id) {
        return parcels.findDetailed(id).orElseThrow(() -> ApiException.notFound("package.notFound"));
    }

    /** Validates the request and copies it onto the package. Throws with every problem found. */
    private void apply(Parcel parcel, ParcelRequest request) {
        if (request == null) {
            throw ApiException.badRequest("request.invalid", null);
        }
        Map<String, String> errors = new LinkedHashMap<>();

        String name = request.customerName() == null ? "" : request.customerName().strip().replaceAll("\\s+", " ");
        if (name.isEmpty()) {
            errors.put("customerName", "customerName.required");
        } else if (name.length() > MAX_NAME) {
            errors.put("customerName", "customerName.tooLong");
        }

        String phone = null;
        if (request.phone() == null || request.phone().isBlank()) {
            errors.put("phone", "phone.required");
        } else {
            phone = PhoneInput.clean(request.phone());
            if (phone == null) {
                errors.put("phone", "phone.invalid");
            }
        }

        BigDecimal price = null;
        try {
            price = DecimalInput.parse(request.price(), MAX_PRICE);
            if (price.signum() <= 0) {
                errors.put("price", "price.positive");
            }
        } catch (InvalidAmountException e) {
            errors.put("price", switch (e.problem()) {
                case EMPTY -> "price.required";
                case TOO_MANY_DECIMALS -> "price.tooManyDecimals";
                case TOO_LARGE -> "price.tooLarge";
                case INVALID -> "price.invalid";
            });
        }

        BigDecimal weight = null;
        if (request.weightKg() != null && !request.weightKg().isBlank()) {
            try {
                weight = DecimalInput.parse(request.weightKg(), MAX_WEIGHT);
                if (weight.signum() <= 0) {
                    errors.put("weightKg", "weight.positive");
                }
            } catch (InvalidAmountException e) {
                errors.put("weightKg", switch (e.problem()) {
                    case EMPTY, INVALID -> "weight.invalid";
                    case TOO_MANY_DECIMALS -> "weight.tooManyDecimals";
                    case TOO_LARGE -> "weight.tooLarge";
                });
            }
        }

        Route route = null;
        RouteCity from = null;
        RouteCity to = null;
        if (request.routeId() == null) {
            errors.put("routeId", "route.required");
        } else {
            route = routes.findWithCities(request.routeId()).orElse(null);
            if (route == null) {
                errors.put("routeId", "route.notFound");
            } else {
                from = cityOnRoute(route, request.fromCityId());
                to = cityOnRoute(route, request.toCityId());
                if (request.fromCityId() == null) {
                    errors.put("fromCityId", "fromCity.required");
                } else if (from == null) {
                    errors.put("fromCityId", "city.notOnRoute");
                }
                if (request.toCityId() == null) {
                    errors.put("toCityId", "toCity.required");
                } else if (to == null) {
                    errors.put("toCityId", "city.notOnRoute");
                }
                if (from != null && to != null && from.getId().equals(to.getId())) {
                    errors.put("toCityId", "city.sameFromTo");
                }
            }
        }

        if (!errors.isEmpty()) {
            throw ApiException.invalidFields(errors);
        }
        parcel.setCustomerName(name);
        parcel.setPhone(phone);
        parcel.setRoute(route);
        parcel.setFromCity(from);
        parcel.setToCity(to);
        parcel.setPriceEur(price);
        parcel.setWeightKg(weight);
    }

    private static RouteCity cityOnRoute(Route route, Long cityId) {
        if (cityId == null) {
            return null;
        }
        return route.getCities().stream().filter(c -> c.getId().equals(cityId)).findFirst().orElse(null);
    }

    static ParcelView toView(Parcel p) {
        return new ParcelView(p.getId(), p.getCode(), p.getCustomerName(), p.getPhone(),
                p.getRoute().getId(), p.getRoute().getName(),
                p.getFromCity().getId(), p.getFromCity().getName(),
                p.getToCity().getId(), p.getToCity().getName(),
                p.getPriceEur().toPlainString(),
                p.getWeightKg() == null ? null : p.getWeightKg().toPlainString(),
                p.getCreatedAt(), p.isSample());
    }
}
