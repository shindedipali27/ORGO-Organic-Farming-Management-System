package com.orgo.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.orgo.entity.Product;

@Repository
public interface ProductRepository extends JpaRepository<Product, Long> {

    // Get products by farmer
    List<Product> findByFarmerId(Long farmerId);

    // Get products by category
    List<Product> findByCategory(String category);

    // Get products by approval status
    List<Product> findByApprovalStatus(String approvalStatus);

    // Search products by name
    List<Product> findByProductNameContainingIgnoreCase(String productName);

    // Filter by organic status
    List<Product> findByOrganicStatus(String organicStatus);

    // Filter by price range
    List<Product> findByPriceBetween(Double minPrice, Double maxPrice);
}