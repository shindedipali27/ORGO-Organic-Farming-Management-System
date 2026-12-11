package com.orgo.service;

import java.util.List;
import java.util.stream.Collectors;
import org.springframework.transaction.annotation.Transactional;

import org.springframework.stereotype.Service;

import com.orgo.entity.Farmer;
import com.orgo.repository.FarmerRepository;
import com.orgo.repository.ProductRepository;
import com.orgo.repository.UserRepository;
import com.orgo.entity.Product;

@Service
public class AdminFarmerService {

    private final FarmerRepository farmerRepository;
    private final ProductRepository productRepository;
    private final UserRepository userRepository;

    public AdminFarmerService(FarmerRepository farmerRepository, ProductRepository productRepository,
            UserRepository userRepository) {
        this.farmerRepository = farmerRepository;
        this.productRepository = productRepository;
        this.userRepository = userRepository;
    }

    // Get all farmers
    public List<Farmer> getAllFarmers() {
        return farmerRepository.findAll().stream()
                .filter(farmer -> farmer.getStatus() == null
                        || !"DELETED".equalsIgnoreCase(farmer.getStatus().trim()))
                .peek(this::populateEmail)
                .collect(Collectors.toList());
    }

    // Get farmer by ID
    public Farmer getFarmerById(Long id) {
        Farmer farmer = farmerRepository.findById(id).orElse(null);
        populateEmail(farmer);
        return farmer;
    }

    private void populateEmail(Farmer farmer) {
        if (farmer == null || farmer.getUserId() == null) {
            return;
        }
        userRepository.findById(farmer.getUserId())
                .ifPresent(user -> farmer.setEmail(user.getEmail()));
    }

    // Approve farmer
    public Farmer approveFarmer(Long id) {

        Farmer farmer = farmerRepository.findById(id).orElse(null);

        if (farmer == null) {
            return null;
        }

        farmer.setStatus("APPROVED");

        return farmerRepository.save(farmer);
    }

    // Reject farmer
    public Farmer rejectFarmer(Long id) {

        Farmer farmer = farmerRepository.findById(id).orElse(null);

        if (farmer == null) {
            return null;
        }

        farmer.setStatus("REJECTED");

        return farmerRepository.save(farmer);
    }

    // Block farmer
    public Farmer blockFarmer(Long id) {

        Farmer farmer = farmerRepository.findById(id).orElse(null);

        if (farmer == null) {
            return null;
        }

        farmer.setStatus("BLOCKED");

        return farmerRepository.save(farmer);
    }

    // Soft-delete the farmer so product/order foreign-key history stays intact.
    @Transactional
    public boolean deleteFarmer(Long id) {
        Farmer farmer = farmerRepository.findById(id).orElse(null);
        if (farmer == null || "DELETED".equalsIgnoreCase(farmer.getStatus())) {
            return false;
        }

        // Preserve product rows and historical order references, but deactivate
        // these products so they no longer appear in public APPROVED listings.
        List<Product> products = productRepository.findByFarmerId(id);
        for (Product product : products) {
            product.setApprovalStatus("INACTIVE");
        }
        productRepository.saveAll(products);

        // The Farmer row must remain because products reference farmers.id.
        farmer.setStatus("DELETED");
        farmerRepository.save(farmer);
        return true;
    }
}