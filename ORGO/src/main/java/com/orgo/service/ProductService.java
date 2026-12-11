package com.orgo.service;

import java.util.List;
import java.util.stream.Collectors;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.orgo.entity.Product;
import com.orgo.repository.ProductRepository;

@Service
public class ProductService {

    private final ProductRepository productRepository;
    private final ReviewService reviewService;
    private final NotificationService notificationService;

    public ProductService(
            ProductRepository productRepository,
            ReviewService reviewService,
            NotificationService notificationService) {

        this.productRepository = productRepository;
        this.reviewService = reviewService;
        this.notificationService = notificationService;
    }

    // Create Product
    public Product saveProduct(Product product) {

        if (product.getApprovalStatus() == null
                || product.getApprovalStatus().isBlank()) {

            product.setApprovalStatus("PENDING");
        }

        Product savedProduct = productRepository.save(product);
        if (savedProduct.getFarmer() != null) {
            notificationService.notifyAdmins("New Product Submitted",
                    savedProduct.getProductName() + " was submitted for approval.", "PRODUCT");
        }
        return savedProduct;
    }

    // Keep only APPROVED products for public listings
    private List<Product> onlyApproved(List<Product> products) {

        return products.stream()
                .filter(p -> p.getApprovalStatus() != null
                        && "APPROVED".equalsIgnoreCase(
                                p.getApprovalStatus().trim()))
                // A blocked, rejected, pending or deleted farmer must not
                // keep selling through an already-approved product listing.
                .filter(p -> p.getFarmer() != null
                        && "APPROVED".equalsIgnoreCase(
                                p.getFarmer().getStatus() == null
                                        ? "" : p.getFarmer().getStatus().trim()))
                .collect(Collectors.toList());
    }

    // Get All APPROVED Products for Home and Shop pages
    public List<Product> getAllProducts() {

        return onlyApproved(productRepository.findAll());
    }

    // Get Product By ID
    public Product getProductById(Long id) {

        return productRepository.findById(id).orElse(null);
    }

    // Get All Products Belonging to a Farmer
    // Keep all statuses for the Farmer Dashboard
    public List<Product> getProductsByFarmerId(Long farmerId) {

        return productRepository.findByFarmerId(farmerId);
    }

    // Get APPROVED Products By Category
    public List<Product> getProductsByCategory(String category) {

        return onlyApproved(productRepository.findByCategory(category));
    }

    // Get Products By Approval Status
    // Retained for compatibility with existing code
    public List<Product> getProductsByApprovalStatus(
            String approvalStatus) {

        return onlyApproved(
                productRepository.findByApprovalStatus(approvalStatus));
    }

    // Search Only APPROVED Products By Name
    public List<Product> searchProducts(String productName) {

        return onlyApproved(
                productRepository
                        .findByProductNameContainingIgnoreCase(productName));
    }

    // Filter Only APPROVED Products By Organic Status
    public List<Product> getProductsByOrganicStatus(
            String organicStatus) {

        return onlyApproved(
                productRepository.findByOrganicStatus(organicStatus));
    }

    // Filter Only APPROVED Products By Price Range
    public List<Product> getProductsByPriceRange(
            Double minPrice,
            Double maxPrice) {

        return onlyApproved(
                productRepository.findByPriceBetween(minPrice, maxPrice));
    }

    // Get Average Rating Of Product
    public Double getAverageRatingByProductId(Long productId) {

        return reviewService.getAverageRatingByProductId(productId);
    }

    // Combined Filter - Only APPROVED Products
    public List<Product> filterProducts(
            String productName,
            String category,
            String organicStatus,
            Double minPrice,
            Double maxPrice,
            Long farmerId,
            Double minRating) {

        // Start with approved products only
        List<Product> products = getAllProducts();

        return products.stream()

                // Product Name Search
                .filter(p -> productName == null
                        || productName.isBlank()
                        || (p.getProductName() != null
                        && p.getProductName().toLowerCase()
                                .contains(productName.toLowerCase())))

                // Category Filter
                .filter(p -> category == null
                        || category.isBlank()
                        || (p.getCategory() != null
                        && p.getCategory().equalsIgnoreCase(category)))

                // Organic Status Filter
                .filter(p -> organicStatus == null
                        || organicStatus.isBlank()
                        || (p.getOrganicStatus() != null
                        && p.getOrganicStatus()
                                .equalsIgnoreCase(organicStatus)))

                // Minimum Price Filter
                .filter(p -> minPrice == null
                        || (p.getPrice() != null
                        && p.getPrice() >= minPrice))

                // Maximum Price Filter
                .filter(p -> maxPrice == null
                        || (p.getPrice() != null
                        && p.getPrice() <= maxPrice))

                // Farmer Filter
                .filter(p -> farmerId == null
                        || (p.getFarmer() != null
                        && p.getFarmer().getId().equals(farmerId)))

                // Minimum Rating Filter
                .filter(p -> {
                    if (minRating == null) {
                        return true;
                    }

                    Double rating =
                            reviewService.getAverageRatingByProductId(
                                    p.getId());

                    return rating != null && rating >= minRating;
                })

                .collect(Collectors.toList());
    }

    // Update Product - Ownership Validation
    @Transactional
    public Product updateProduct(
            Long id,
            Product product,
            Long farmerId) {

        Product existingProduct =
                productRepository.findById(id).orElse(null);

        if (existingProduct == null) {
            return null;
        }

        if (existingProduct.getFarmer() == null
                || !existingProduct.getFarmer().getId().equals(farmerId)) {

            throw new AccessDeniedException(
                    "You are not allowed to update this product.");
        }

        Double oldPrice = existingProduct.getPrice();
        Integer oldQuantity = existingProduct.getQuantity();

        existingProduct.setProductName(product.getProductName());
        existingProduct.setCategory(product.getCategory());
        existingProduct.setPrice(product.getPrice());
        existingProduct.setQuantity(product.getQuantity());
        existingProduct.setUnit(product.getUnit());
        existingProduct.setDescription(product.getDescription());
        existingProduct.setImage(product.getImage());
        existingProduct.setOrganicStatus(product.getOrganicStatus());

        // Farmer ownership and approval status cannot be changed here.
        Product savedProduct = productRepository.save(existingProduct);
        notificationService.notifyWishlistProductChanged(
                savedProduct, oldPrice, oldQuantity);
        return savedProduct;
    }

    // Approve Product
    public Product approveProduct(Long id) {

        Product product =
                productRepository.findById(id).orElse(null);

        if (product == null) {
            return null;
        }

        String oldStatus = product.getApprovalStatus();
        product.setApprovalStatus("APPROVED");

        Product approvedProduct = productRepository.save(product);

        if ((oldStatus == null || !"APPROVED".equalsIgnoreCase(oldStatus.trim()))
                && approvedProduct.getFarmer() != null
                && approvedProduct.getFarmer().getUserId() != null) {

            notificationService.productApproved(
                    approvedProduct.getFarmer().getUserId(),
                    approvedProduct.getId());
        }

        return approvedProduct;
    }

    // Reject Product
    public Product rejectProduct(Long id) {

        Product product =
                productRepository.findById(id).orElse(null);

        if (product == null) {
            return null;
        }

        String oldStatus = product.getApprovalStatus();
        product.setApprovalStatus("REJECTED");

        Product rejectedProduct = productRepository.save(product);

        if ((oldStatus == null || !"REJECTED".equalsIgnoreCase(oldStatus.trim()))
                && rejectedProduct.getFarmer() != null
                && rejectedProduct.getFarmer().getUserId() != null) {

            notificationService.productRejected(
                    rejectedProduct.getFarmer().getUserId(),
                    rejectedProduct.getId());
        }

        return rejectedProduct;
    }

    // Delete Product - Ownership Validation
    @Transactional
    public boolean deleteProduct(Long id, Long farmerId) {

        Product existingProduct =
                productRepository.findById(id).orElse(null);

        if (existingProduct == null) {
            return false;
        }

        if (existingProduct.getFarmer() == null
                || !existingProduct.getFarmer().getId().equals(farmerId)) {

            throw new AccessDeniedException(
                    "You are not allowed to delete this product.");
        }

        productRepository.delete(existingProduct);
        return true;
    }
}
