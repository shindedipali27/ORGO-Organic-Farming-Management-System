package com.orgo.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.orgo.entity.OrganicVerification;

@Repository
public interface OrganicVerificationRepository
        extends JpaRepository<OrganicVerification, Long> {

    List<OrganicVerification> findByFarmerId(Long farmerId);

    List<OrganicVerification> findByProductId(Long productId);

    List<OrganicVerification> findByStatus(String status);
}