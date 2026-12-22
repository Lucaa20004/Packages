package com.pletl.pack.parcel;

import com.pletl.pack.parcel.ParcelDtos.ParcelList;
import com.pletl.pack.parcel.ParcelDtos.ParcelRequest;
import com.pletl.pack.parcel.ParcelDtos.ParcelView;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/packages")
public class ParcelController {

    private final ParcelService service;

    public ParcelController(ParcelService service) {
        this.service = service;
    }

    /** GET /api/packages?q=munich&routeId=1&limit=200 */
    @GetMapping
    public ParcelList list(@RequestParam(required = false) String q,
                           @RequestParam(required = false) Long routeId,
                           @RequestParam(defaultValue = "200") int limit) {
        return service.search(q, routeId, Math.min(limit, 1000));
    }

    @GetMapping("/{id}")
    public ParcelView get(@PathVariable Long id) {
        return service.get(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ParcelView create(@RequestBody ParcelRequest request) {
        return service.create(request);
    }

    @PutMapping("/{id}")
    public ParcelView update(@PathVariable Long id, @RequestBody ParcelRequest request) {
        return service.update(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }
}
