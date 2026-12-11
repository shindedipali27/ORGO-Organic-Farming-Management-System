package com.orgo.service;

import java.util.List;
import java.util.Objects;
import java.time.LocalDate;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.scheduling.annotation.Scheduled;

import com.orgo.entity.Notification;
import com.orgo.repository.NotificationRepository;
import com.orgo.repository.CustomerRepository;
import com.orgo.repository.WishlistRepository;
import com.orgo.entity.Customer;
import com.orgo.entity.Wishlist;
import com.orgo.entity.Product;
import com.orgo.entity.Crop;
import com.orgo.entity.Farmer;
import com.orgo.repository.CropRepository;
import com.orgo.repository.FarmerRepository;
import com.orgo.repository.UserRepository;
import com.orgo.entity.User;

@Service
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final CustomerRepository customerRepository;
    private final WishlistRepository wishlistRepository;
    private final CropRepository cropRepository;
    private final FarmerRepository farmerRepository;
    private final UserRepository userRepository;

    public NotificationService(
            NotificationRepository notificationRepository,
            CustomerRepository customerRepository,
            WishlistRepository wishlistRepository,
            CropRepository cropRepository,
            FarmerRepository farmerRepository,
            UserRepository userRepository) {
        this.notificationRepository = notificationRepository;
        this.customerRepository = customerRepository;
        this.wishlistRepository = wishlistRepository;
        this.cropRepository = cropRepository;
        this.farmerRepository = farmerRepository;
        this.userRepository = userRepository;
    }

    /**
     * Orders store customers.id, while notifications are scoped to users.id.
     * Resolve the profile ID to its owning login account before saving.
     */
    private Long resolveCustomerUserId(Long customerId) {
        if (customerId == null) return null;
        Customer customer = customerRepository.findById(customerId).orElse(null);
        return customer == null ? null : customer.getUserId();
    }

    private Notification createCustomerNotification(
            Long customerId, String title, String message, String type) {
        Long userId = resolveCustomerUserId(customerId);
        if (userId == null) return null;
        return createNotification(userId, title, message, type);
    }

    /**
     * Notify customers who wishlisted a product when its price drops or
     * stock changes from unavailable to available.
     */
    @Transactional
    public void notifyWishlistProductChanged(Product product,
            Double oldPrice, Integer oldQuantity) {
        if (product == null || product.getId() == null) return;
        boolean priceDropped = oldPrice != null && product.getPrice() != null
                && product.getPrice() < oldPrice;
        boolean backInStock = oldQuantity != null && oldQuantity <= 0
                && product.getQuantity() != null && product.getQuantity() > 0;
        if (!priceDropped && !backInStock) return;

        for (Wishlist wishlist : wishlistRepository.findByProduct_Id(product.getId())) {
            if (wishlist == null || wishlist.getCustomerId() == null) continue;
            Long userId = resolveCustomerUserId(wishlist.getCustomerId());
            if (userId == null) continue;

            if (priceDropped) {
                createNotification(userId, "Wishlist Price Drop",
                        product.getProductName() + " is now available at a lower price (₹"
                                + product.getPrice() + ").", "WISHLIST_PRICE_DROP");
            }
            if (backInStock) {
                createNotification(userId, "Wishlist Item Back in Stock",
                        product.getProductName() + " is back in stock.", "WISHLIST_BACK_IN_STOCK");
            }
        }
    }

    /**
     * Send an event notification to each active administrator account.
     * Notifications remain scoped to the admin login user, so the same
     * /mine API can safely serve the navbar and the full Notifications page.
     */
    @Transactional
    public void notifyAdmins(String title, String message, String type) {
        for (User admin : userRepository.findByRoleIgnoreCase("ADMIN")) {
            if (admin != null && admin.getId() != null) {
                createNotification(admin.getId(), title, message, type);
            }
        }
    }

    // =====================================================
    // BASIC NOTIFICATION CRUD
    // =====================================================

    public Notification saveNotification(Notification notification) {
        return notificationRepository.save(notification);
    }

    public List<Notification> getAllNotifications() {
        return notificationRepository.findAll();
    }

    public Notification getNotificationById(Long id) {
        return notificationRepository.findById(id).orElse(null);
    }

    public List<Notification> getNotificationsByUserId(Long userId) {
        return notificationRepository.findByUserId(userId);
    }

    // =====================================================
    // UNREAD NOTIFICATIONS
    // =====================================================

    public long getUnreadCount(Long userId) {

        if (userId == null) {
            return 0;
        }

        return notificationRepository.findByUserId(userId)
                .stream()
                .filter(notification -> !notification.isRead())
                .count();
    }

    // =====================================================
    // MARK ONE NOTIFICATION AS READ
    // =====================================================

    @Transactional
    public Notification markAsRead(Long notificationId, Long userId) {

        if (notificationId == null || userId == null) {
            return null;
        }

        Notification notification = notificationRepository
                .findById(notificationId)
                .orElse(null);

        // Notification must belong to the logged-in user.
        if (notification == null
                || !Objects.equals(notification.getUserId(), userId)) {
            return null;
        }

        notification.setRead(true);

        return notificationRepository.save(notification);
    }

    // =====================================================
    // MARK ALL USER NOTIFICATIONS AS READ
    // =====================================================

    @Transactional
    public void markAllAsRead(Long userId) {

        if (userId == null) {
            return;
        }

        List<Notification> notifications =
                notificationRepository.findByUserId(userId);

        for (Notification notification : notifications) {

            if (!notification.isRead()) {
                notification.setRead(true);
            }
        }

        notificationRepository.saveAll(notifications);
    }

    // =====================================================
    // UPDATE NOTIFICATION
    // =====================================================

    public Notification updateNotification(
            Long id,
            Notification notification) {

        Notification existing =
                notificationRepository.findById(id).orElse(null);

        if (existing == null || notification == null) {
            return null;
        }

        existing.setUserId(notification.getUserId());
        existing.setTitle(notification.getTitle());
        existing.setMessage(notification.getMessage());
        existing.setType(notification.getType());
        existing.setRead(notification.isRead());

        return notificationRepository.save(existing);
    }

    // =====================================================
    // DELETE NOTIFICATION
    // =====================================================

    public boolean deleteNotification(Long id) {

        if (id == null || !notificationRepository.existsById(id)) {
            return false;
        }

        notificationRepository.deleteById(id);

        return true;
    }

    /** Delete only a notification owned by the authenticated user. */
    @Transactional
    public boolean deleteNotification(Long id, Long userId) {

        if (id == null || userId == null) {
            return false;
        }

        Notification notification = notificationRepository
                .findById(id)
                .orElse(null);

        if (notification == null
                || !Objects.equals(notification.getUserId(), userId)) {
            return false;
        }

        notificationRepository.delete(notification);
        return true;
    }

    // =====================================================
    // HELPER METHOD
    // =====================================================

    private Notification createNotification(
            Long userId,
            String title,
            String message,
            String type) {

        Notification notification = new Notification();

        notification.setUserId(userId);
        notification.setTitle(title);
        notification.setMessage(message);
        notification.setType(type);
        notification.setRead(false);

        return notificationRepository.save(notification);
    }

    // =====================================================
    // ORDER NOTIFICATIONS
    // =====================================================

    public Notification orderReceivedByFarmer(
            Long farmerUserId,
            Long orderId,
            String productName) {

        String safeProductName =
                (productName == null || productName.isBlank())
                        ? "your product"
                        : productName;

        return createNotification(
                farmerUserId,
                "New Order Received",
                "A customer placed order #" + orderId
                        + " for " + safeProductName + ".",
                "ORDER"
        );
    }

    public Notification orderPlaced(
            Long userId,
            Long orderId) {

        return createCustomerNotification(
                userId,
                "Order Placed",
                "Your order #" + orderId
                        + " has been placed successfully.",
                "ORDER"
        );
    }

    public Notification orderConfirmed(
            Long userId,
            Long orderId) {

        return createCustomerNotification(
                userId,
                "Order Confirmed",
                "Your order #" + orderId
                        + " has been confirmed.",
                "ORDER"
        );
    }

    public Notification orderPacked(
            Long userId,
            Long orderId) {

        return createCustomerNotification(
                userId,
                "Order Packed",
                "Your order #" + orderId + " has been packed.",
                "ORDER"
        );
    }

    public Notification orderShipped(
            Long userId,
            Long orderId) {

        return createCustomerNotification(
                userId,
                "Order Shipped",
                "Your order #" + orderId + " has been shipped.",
                "ORDER"
        );
    }

    public Notification orderDelivered(
            Long userId,
            Long orderId) {

        return createCustomerNotification(
                userId,
                "Order Delivered",
                "Your order #" + orderId
                        + " has been delivered successfully.",
                "ORDER"
        );
    }

    public Notification orderOutForDelivery(
            Long userId,
            Long orderId) {

        return createCustomerNotification(
                userId,
                "Order Out for Delivery",
                "Your order #" + orderId
                        + " is out for delivery.",
                "ORDER"
        );
    }

    public Notification orderCancelled(
            Long userId,
            Long orderId) {

        return createCustomerNotification(
                userId,
                "Order Cancelled",
                "Your order #" + orderId + " has been cancelled.",
                "ORDER"
        );
    }

    // =====================================================
    // PRODUCT NOTIFICATIONS
    // =====================================================

    public Notification productApproved(
            Long userId,
            Long productId) {

        return createNotification(
                userId,
                "Product Approved",
                "Your product #" + productId
                        + " has been approved by Admin.",
                "PRODUCT"
        );
    }

    public Notification productRejected(
            Long userId,
            Long productId) {

        return createNotification(
                userId,
                "Product Rejected",
                "Your product #" + productId
                        + " has been rejected by Admin.",
                "PRODUCT"
        );
    }

    // =====================================================
    // ORGANIC VERIFICATION NOTIFICATIONS
    // =====================================================

    public Notification organicVerificationApproved(
            Long userId,
            Long verificationId) {

        return createNotification(
                userId,
                "Organic Verification Approved",
                "Your organic verification #" + verificationId
                        + " has been approved by Admin.",
                "ORGANIC_VERIFICATION"
        );
    }

    public Notification organicVerificationRejected(
            Long userId,
            Long verificationId) {

        return createNotification(
                userId,
                "Organic Verification Rejected",
                "Your organic verification #" + verificationId
                        + " has been rejected by Admin.",
                "ORGANIC_VERIFICATION"
        );
    }

    // =====================================================
    // CROP / HARVEST NOTIFICATIONS
    // =====================================================

    public Notification cropReadyForHarvest(
            Long userId,
            Long cropId,
            String cropName) {

        if (userId == null || cropId == null) return null;
        String safeCropName = (cropName == null || cropName.isBlank())
                ? "your crop" : cropName;
        String message = "Your crop " + safeCropName
                + " is ready for harvest. (Crop ID: " + cropId + ")";

        // One harvest reminder per crop per user, even when the scheduler runs daily.
        boolean alreadySent = notificationRepository.findByUserId(userId).stream()
                .anyMatch(n -> "CROP".equalsIgnoreCase(n.getType())
                        && n.getMessage() != null
                        && n.getMessage().endsWith("(Crop ID: " + cropId + ")"));
        if (alreadySent) return null;

        return createNotification(userId, "Crop Ready for Harvest", message, "CROP");
    }

    /**
     * Every morning, notify the owning farmer once when a crop's expected harvest
     * date has arrived or passed. No database schema change is needed.
     */
    @Scheduled(cron = "0 0 8 * * *")
    @Transactional
    public void sendHarvestReminders() {
        LocalDate today = LocalDate.now();
        for (Crop crop : cropRepository.findAll()) {
            if (crop == null || crop.getId() == null || crop.getExpectedHarvest() == null
                    || crop.getExpectedHarvest().isAfter(today) || crop.getFarm() == null
                    || crop.getFarm().getFarmerId() == null) {
                continue;
            }

            String status = crop.getStatus();
            if (status != null && ("HARVESTED".equalsIgnoreCase(status.trim())
                    || "COMPLETED".equalsIgnoreCase(status.trim())
                    || "CANCELLED".equalsIgnoreCase(status.trim()))) {
                continue;
            }

            Farmer farmer = farmerRepository.findById(crop.getFarm().getFarmerId()).orElse(null);
            if (farmer != null && farmer.getUserId() != null) {
                cropReadyForHarvest(farmer.getUserId(), crop.getId(), crop.getCropName());
            }
        }
    }
}