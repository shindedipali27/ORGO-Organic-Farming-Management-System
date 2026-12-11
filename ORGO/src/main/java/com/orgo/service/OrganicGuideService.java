package com.orgo.service;

import java.util.List;

import org.springframework.stereotype.Service;

import com.orgo.entity.OrganicGuide;
import com.orgo.repository.OrganicGuideRepository;

@Service
public class OrganicGuideService {

    private final OrganicGuideRepository organicGuideRepository;

    public OrganicGuideService(
            OrganicGuideRepository organicGuideRepository) {
        this.organicGuideRepository = organicGuideRepository;
    }

    public OrganicGuide saveGuide(OrganicGuide guide) {
        return organicGuideRepository.save(guide);
    }

    public List<OrganicGuide> getAllGuides() {
        return organicGuideRepository.findAll();
    }

    public OrganicGuide getGuideById(Long id) {
        return organicGuideRepository.findById(id).orElse(null);
    }

    public OrganicGuide updateGuide(
            Long id, OrganicGuide guide) {

        OrganicGuide existingGuide =
                organicGuideRepository.findById(id).orElse(null);

        if (existingGuide == null) {
            return null;
        }

        existingGuide.setTitle(guide.getTitle());
        existingGuide.setContent(guide.getContent());
        existingGuide.setCategory(guide.getCategory());

        return organicGuideRepository.save(existingGuide);
    }

    public boolean deleteGuide(Long id) {

        if (!organicGuideRepository.existsById(id)) {
            return false;
        }

        organicGuideRepository.deleteById(id);
        return true;
    }
}