package com.orgo.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import com.orgo.entity.Farmer;
import com.orgo.entity.Product;
import com.orgo.entity.User;
import com.orgo.repository.FarmerRepository;
import com.orgo.service.ProductService;
import com.orgo.service.UserService;

@RestController
@RequestMapping("/api/products")
@CrossOrigin
public class ProductController {

    private final ProductService productService;
    private final FarmerRepository farmerRepository;
    private final UserService userService;

    public ProductController(
            ProductService productService,
            FarmerRepository farmerRepository,
            UserService userService) {

        this.productService = productService;
        this.farmerRepository = farmerRepository;
        this.userService = userService;
    }

    // Resolve the authenticated farmer from the server session
    private Farmer getCurrentFarmer(Authentication authentication) {

        if (authentication == null
                || !authentication.isAuthenticated()
                || "anonymousUser".equals(
                        String.valueOf(authentication.getPrincipal()))) {

            throw new AccessDeniedException(
                    "Please log in first.");
        }

        boolean isFarmer = authentication.getAuthorities()
                .stream()
                .anyMatch(authority ->
                        "ROLE_FARMER".equals(
                                authority.getAuthority()));

        if (!isFarmer) {
            throw new AccessDeniedException(
                    "Farmer account required.");
        }

        String username = authentication.getName();

        User user = userService.findByUsername(username);

        if (user == null) {
            user = userService.findByEmail(username);
        }

        if (user == null) {
            throw new AccessDeniedException(
                    "Logged-in user was not found.");
        }

        Farmer farmer = farmerRepository
                .findFirstByUserIdOrderByIdAsc(user.getId());

        if (farmer == null) {
            throw new AccessDeniedException(
                    "Farmer profile was not found.");
        }

        return farmer;
    }

    // =====================================================
    // CREATE PRODUCT
    // Only the logged-in farmer can add a product.
    // Approval status is always PENDING initially.
    // =====================================================

    @PostMapping
    public ResponseEntity<Product> saveProduct(
            @RequestBody Product product,
            Authentication authentication) {

        Farmer farmer = getCurrentFarmer(authentication);

        product.setId(null);
        product.setFarmer(farmer);
        product.setApprovalStatus("PENDING");

        Product savedProduct =
                productService.saveProduct(product);

        return ResponseEntity.ok(savedProduct);
    }

    // =====================================================
    // GET ALL APPROVED PRODUCTS
    // Used by public Shop and product listing pages.
    // =====================================================

    @GetMapping
    public ResponseEntity<List<Product>> getAllProducts() {

        return ResponseEntity.ok(
                productService.getAllProducts());
    }

    // =====================================================
    // FILTER PRODUCTS
    // =====================================================

    @GetMapping("/filter")
    public ResponseEntity<List<Product>> filterProducts(
            @RequestParam(required = false) String productName,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String organicStatus,
            @RequestParam(required = false) Double minPrice,
            @RequestParam(required = false) Double maxPrice,
            @RequestParam(required = false) Long farmerId,
            @RequestParam(required = false) Double minRating) {

        return ResponseEntity.ok(
                productService.filterProducts(
                        productName,
                        category,
                        organicStatus,
                        minPrice,
                        maxPrice,
                        farmerId,
                        minRating));
    }

    // =====================================================
    // GET PRODUCT BY ID
    // =====================================================

    @GetMapping("/{id}")
    public ResponseEntity<Product> getProductById(
            @PathVariable Long id) {

        Product product =
                productService.getProductById(id);

        if (product != null) {
            return ResponseEntity.ok(product);
        }

        return ResponseEntity.notFound().build();
    }

    // =====================================================
    // GET PRODUCTS BY FARMER
    // SECURITY: A farmer can access only their own products.
    // =====================================================

    @GetMapping("/farmer/{farmerId}")
    public ResponseEntity<List<Product>> getProductsByFarmerId(
            @PathVariable Long farmerId,
            Authentication authentication) {

        Farmer currentFarmer =
                getCurrentFarmer(authentication);

        // Verify that the requested farmer ID belongs
        // to the currently authenticated farmer.
        if (!currentFarmer.getId().equals(farmerId)) {

            throw new AccessDeniedException(
                    "You are not allowed to view another farmer's products.");
        }

        // Return all products belonging to this farmer,
        // including PENDING, APPROVED and REJECTED products.
        return ResponseEntity.ok(
                productService.getProductsByFarmerId(
                        currentFarmer.getId()));
    }

    // =====================================================
    // GET PRODUCTS BY CATEGORY
    // =====================================================

    @GetMapping("/category/{category}")
    public ResponseEntity<List<Product>> getProductsByCategory(
            @PathVariable String category) {

        return ResponseEntity.ok(
                productService.getProductsByCategory(category));
    }

    // =====================================================
    // GET PRODUCTS BY APPROVAL STATUS
    // Existing service logic is preserved.
    // =====================================================

    @GetMapping("/approval/{approvalStatus}")
    public ResponseEntity<List<Product>> getProductsByApprovalStatus(
            @PathVariable String approvalStatus) {

        return ResponseEntity.ok(
                productService.getProductsByApprovalStatus(
                        approvalStatus));
    }

    // =====================================================
    // SEARCH PRODUCTS BY NAME
    // =====================================================

    @GetMapping("/search")
    public ResponseEntity<List<Product>> searchProducts(
            @RequestParam String productName) {

        return ResponseEntity.ok(
                productService.searchProducts(productName));
    }

    // =====================================================
    // FILTER PRODUCTS BY ORGANIC STATUS
    // =====================================================

    @GetMapping("/organic-status")
    public ResponseEntity<List<Product>> getProductsByOrganicStatus(
            @RequestParam String organicStatus) {

        return ResponseEntity.ok(
                productService.getProductsByOrganicStatus(
                        organicStatus));
    }

    // =====================================================
    // FILTER PRODUCTS BY PRICE RANGE
    // =====================================================

    @GetMapping("/price-range")
    public ResponseEntity<List<Product>> getProductsByPriceRange(
            @RequestParam Double minPrice,
            @RequestParam Double maxPrice) {

        return ResponseEntity.ok(
                productService.getProductsByPriceRange(
                        minPrice,
                        maxPrice));
    }

    // =====================================================
    // APPROVE PRODUCT
    // Admin access is restricted through SecurityConfig.
    // =====================================================

    @PutMapping("/{id}/approve")
    public ResponseEntity<Product> approveProduct(
            @PathVariable Long id) {

        Product product =
                productService.approveProduct(id);

        if (product != null) {
            return ResponseEntity.ok(product);
        }

        return ResponseEntity.notFound().build();
    }

    // =====================================================
    // REJECT PRODUCT
    // Admin access is restricted through SecurityConfig.
    // =====================================================

    @PutMapping("/{id}/reject")
    public ResponseEntity<Product> rejectProduct(
            @PathVariable Long id) {

        Product product =
                productService.rejectProduct(id);

        if (product != null) {
            return ResponseEntity.ok(product);
        }

        return ResponseEntity.notFound().build();
    }

    // =====================================================
    // UPDATE PRODUCT
    // The service verifies product ownership.
    // =====================================================

    @PutMapping("/{id}")
    public ResponseEntity<Product> updateProduct(
            @PathVariable Long id,
            @RequestBody Product product,
            Authentication authentication) {

        Farmer farmer =
                getCurrentFarmer(authentication);

        Product updatedProduct =
                productService.updateProduct(
                        id,
                        product,
                        farmer.getId());

        if (updatedProduct != null) {
            return ResponseEntity.ok(updatedProduct);
        }

        return ResponseEntity.notFound().build();
    }

    // =====================================================
    // DELETE PRODUCT
    // The service verifies product ownership.
    // =====================================================

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteProduct(
            @PathVariable Long id,
            Authentication authentication) {

        Farmer farmer =
                getCurrentFarmer(authentication);

        boolean deleted =
                productService.deleteProduct(
                        id,
                        farmer.getId());

        if (deleted) {
            return ResponseEntity.noContent().build();
        }

        return ResponseEntity.notFound().build();
    }
}