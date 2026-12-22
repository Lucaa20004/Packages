package com.pletl.pack.parcel;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface ParcelRepository extends JpaRepository<Parcel, Long> {

    @Query("""
            select p from Parcel p
            join fetch p.route join fetch p.fromCity join fetch p.toCity
            order by p.createdAt desc, p.id desc""")
    List<Parcel> findAllNewestFirst();

    @Query("""
            select p from Parcel p
            join fetch p.route join fetch p.fromCity join fetch p.toCity
            where p.route.id = :routeId
            order by p.createdAt desc, p.id desc""")
    List<Parcel> findByRouteNewestFirst(Long routeId);

    @Query("""
            select p from Parcel p
            join fetch p.route join fetch p.fromCity join fetch p.toCity
            where p.id = :id""")
    Optional<Parcel> findDetailed(Long id);

    boolean existsByCode(String code);

    long countByRouteId(Long routeId);

    @Query("select count(p) from Parcel p where p.fromCity.id = :cityId or p.toCity.id = :cityId")
    long countUsingCity(Long cityId);

    /** Rows of [routeId, count]. */
    @Query("select p.route.id, count(p) from Parcel p group by p.route.id")
    List<Object[]> countPerRoute();

    /** Rows of [cityId, count] for from cities. */
    @Query("select p.fromCity.id, count(p) from Parcel p group by p.fromCity.id")
    List<Object[]> countPerFromCity();

    /** Rows of [cityId, count] for to cities. */
    @Query("select p.toCity.id, count(p) from Parcel p group by p.toCity.id")
    List<Object[]> countPerToCity();
}
