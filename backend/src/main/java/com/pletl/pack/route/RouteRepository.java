package com.pletl.pack.route;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface RouteRepository extends JpaRepository<Route, Long> {

    @Query("select distinct r from Route r left join fetch r.cities order by r.name")
    List<Route> findAllWithCities();

    @Query("select r from Route r left join fetch r.cities where r.id = :id")
    Optional<Route> findWithCities(Long id);

    boolean existsByNameIgnoreCase(String name);

    boolean existsByNameIgnoreCaseAndIdNot(String name, Long id);
}
