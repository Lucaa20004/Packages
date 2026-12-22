package com.pletl.pack.parcel;

import com.pletl.pack.route.Route;
import com.pletl.pack.route.RouteCity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.temporal.ChronoUnit;

/**
 * A package registered by an employee. Named "Parcel" in Java only because "package" is a
 * Java keyword; the table, API and UI all call it a package.
 */
@Entity
@Table(name = "packages")
public class Parcel {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Set once at creation, never changed. */
    @Column(nullable = false, length = 10, unique = true, updatable = false)
    private String code;

    @Column(name = "customer_name", nullable = false, length = 120)
    private String customerName;

    @Column(nullable = false, length = 40)
    private String phone;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "route_id", nullable = false)
    private Route route;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "from_city_id", nullable = false)
    private RouteCity fromCity;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "to_city_id", nullable = false)
    private RouteCity toCity;

    @Column(name = "price_eur", nullable = false, precision = 10, scale = 2)
    private BigDecimal priceEur;

    @Column(name = "weight_kg", precision = 8, scale = 2)
    private BigDecimal weightKg;

    @Column(nullable = false)
    private boolean sample;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    protected Parcel() {
    }

    public Parcel(String code) {
        this.code = code;
        this.createdAt = Instant.now().truncatedTo(ChronoUnit.MICROS); // the precision the database keeps
    }

    public Long getId() {
        return id;
    }

    public String getCode() {
        return code;
    }

    public String getCustomerName() {
        return customerName;
    }

    public void setCustomerName(String customerName) {
        this.customerName = customerName;
    }

    public String getPhone() {
        return phone;
    }

    public void setPhone(String phone) {
        this.phone = phone;
    }

    public Route getRoute() {
        return route;
    }

    public void setRoute(Route route) {
        this.route = route;
    }

    public RouteCity getFromCity() {
        return fromCity;
    }

    public void setFromCity(RouteCity fromCity) {
        this.fromCity = fromCity;
    }

    public RouteCity getToCity() {
        return toCity;
    }

    public void setToCity(RouteCity toCity) {
        this.toCity = toCity;
    }

    public BigDecimal getPriceEur() {
        return priceEur;
    }

    public void setPriceEur(BigDecimal priceEur) {
        this.priceEur = priceEur;
    }

    public BigDecimal getWeightKg() {
        return weightKg;
    }

    public void setWeightKg(BigDecimal weightKg) {
        this.weightKg = weightKg;
    }

    public boolean isSample() {
        return sample;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
