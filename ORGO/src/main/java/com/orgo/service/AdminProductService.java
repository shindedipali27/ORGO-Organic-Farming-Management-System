package com.orgo.service;

import java.util.List;

import org.springframework.stereotype.Service;

import com.orgo.entity.Product;
import com.orgo.repository.ProductRepository;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdminProductService {

    private final ProductRepository productRepository;
    private final NotificationService notificationService;

    public AdminProductService(ProductRepository productRepository,
                               NotificationService notificationService) {
        this.productRepository = productRepository;
        this.notificationService = notificationService;
    }

    // Get all products
    public List<Product> getAllProducts() {
        return productRepository.findAll();
    }

    // Get product by ID
    public Product getProductById(Long id) {
        return productRepository.findById(id).orElse(null);
    }

    // Get products by approval status
    public List<Product> getProductsByApprovalStatus(String approvalStatus) {
        return productRepository.findByApprovalStatus(approvalStatus);
    }

    // Approve product
    public Product approveProduct(Long id) {

        Product product = productRepository.findById(id).orElse(null);

        if (product == null) {
            return null;
        }

        String oldStatus = product.getApprovalStatus();
        product.setApprovalStatus("APPROVED");
        Product saved = productRepository.save(product);

        if ((oldStatus == null || !"APPROVED".equalsIgnoreCase(oldStatus.trim()))
                && saved.getFarmer() != null
                && saved.getFarmer().getUserId() != null) {
            notificationService.productApproved(saved.getFarmer().getUserId(), saved.getId());
        }
        return saved;
    }

    // Reject product
    public Product rejectProduct(Long id) {

        Product product = productRepository.findById(id).orElse(null);

        if (product == null) {
            return null;
        }

        String oldStatus = product.getApprovalStatus();
        product.setApprovalStatus("REJECTED");
        Product saved = productRepository.save(product);

        if ((oldStatus == null || !"REJECTED".equalsIgnoreCase(oldStatus.trim()))
                && saved.getFarmer() != null
                && saved.getFarmer().getUserId() != null) {
            notificationService.productRejected(saved.getFarmer().getUserId(), saved.getId());
        }
        return saved;
    }

    // Update product
    @Transactional
    public Product updateProduct(Long id, Product product) {

        Product existingProduct =
                productRepository.findById(id).orElse(null);

        if (existingProduct == null) {
            return null;
        }

        Double oldPrice = existingProduct.getPrice();
        Integer oldQuantity = existingProduct.getQuantity();

        existingProduct.setProductName(product.getProductName());
        existingProduct.setCategory(product.getCategory());
        existingProduct.setPrice(product.getPrice());
        existingProduct.setQuantity(product.getQuantity());
        existingProduct.setDescription(product.getDescription());
        existingProduct.setImage(product.getImage());
        existingProduct.setOrganicStatus(product.getOrganicStatus());
        existingProduct.setFarmer(product.getFarmer());
        Product saved = productRepository.save(existingProduct);
        notificationService.notifyWishlistProductChanged(saved, oldPrice, oldQuantity);
        return saved;
    }

    // Delete product
    public boolean deleteProduct(Long id) {

        if (!productRepository.existsById(id)) {
            return false;
        }

        productRepository.deleteById(id);
        return true;
    }
}