package com.orgo.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.orgo.entity.OrganicGuide;
import com.orgo.service.OrganicGuideService;

@RestController
@RequestMapping("/api/guides")
@CrossOrigin
public class OrganicGuideController {

    private final OrganicGuideService organicGuideService;

    public OrganicGuideController(
            OrganicGuideService organicGuideService) {
        this.organicGuideService = organicGuideService;
    }

    @PostMapping
    public ResponseEntity<OrganicGuide> createGuide(
            @RequestBody OrganicGuide guide) {

        OrganicGuide savedGuide =
                organicGuideService.saveGuide(guide);

        return ResponseEntity.ok(savedGuide);
    }

    @GetMapping
    public ResponseEntity<List<OrganicGuide>> getAllGuides() {

        return ResponseEntity.ok(
                organicGuideService.getAllGuides()
        );
    }

    @GetMapping("/{id}")
    public ResponseEntity<OrganicGuide> getGuideById(
            @PathVariable Long id) {

        OrganicGuide guide =
                organicGuideService.getGuideById(id);

        if (guide != null) {
            return ResponseEntity.ok(guide);
        }

        return ResponseEntity.notFound().build();
    }

    @PutMapping("/{id}")
    public ResponseEntity<OrganicGuide> updateGuide(
            @PathVariable Long id,
            @RequestBody OrganicGuide guide) {

        OrganicGuide updatedGuide =
                organicGuideService.updateGuide(id, guide);

        if (updatedGuide != null) {
            return ResponseEntity.ok(updatedGuide);
        }

        return ResponseEntity.notFound().build();
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteGuide(
            @PathVariable Long id) {

        boolean deleted =
                organicGuideService.deleteGuide(id);

        if (deleted) {
            return ResponseEntity.noContent().build();
        }

        return ResponseEntity.notFound().build();
    }
}