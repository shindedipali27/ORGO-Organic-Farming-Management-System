package com.orgo.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.orgo.entity.OrganicGuide;

@Repository
public interface OrganicGuideRepository
        extends JpaRepository<OrganicGuide, Long> {
}