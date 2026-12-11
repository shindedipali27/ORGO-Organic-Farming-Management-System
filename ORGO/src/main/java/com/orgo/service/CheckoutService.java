
package com.orgo.service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.LinkedHashSet;
import java.util.Set;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.orgo.entity.Cart;
import com.orgo.entity.Checkout;
import com.orgo.entity.Order;
import com.orgo.entity.OrderItem;
import com.orgo.entity.Product;
import com.orgo.repository.CartRepository;
import com.orgo.repository.CheckoutRepository;
import com.orgo.repository.OrderItemRepository;
import com.orgo.repository.ProductRepository;

@Service
public class CheckoutService {

    @Autowired
    private CheckoutRepository checkoutRepository;

    @Autowired
    private OrderService orderService;

    @Autowired
    private CartRepository cartRepository;

    @Autowired
    private OrderItemRepository orderItemRepository;

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private NotificationService notificationService;

    // Create Checkout + Order + OrderItems + Update Stock + Clear Cart
    @Transactional
    public Checkout createCheckout(Checkout checkout) {

        // Buy Now processes only the selected product and leaves the customer's saved cart untouched.
        boolean buyNow = checkout.getBuyNowProductId() != null;
        List<Cart> cartItems;
        if (buyNow) {
            Integer requestedQuantity = checkout.getBuyNowQuantity();
            if (requestedQuantity == null || requestedQuantity <= 0) {
                throw new RuntimeException("Buy Now quantity must be greater than 0.");
            }
            Product selectedProduct = productRepository.findById(checkout.getBuyNowProductId())
                    .orElseThrow(() -> new RuntimeException("Selected product was not found."));
            Cart selectedItem = new Cart();
            selectedItem.setCustomerId(checkout.getCustomerId());
            selectedItem.setProduct(selectedProduct);
            selectedItem.setQuantity(requestedQuantity);
            cartItems = new java.util.ArrayList<>();
            cartItems.add(selectedItem);
        } else {
            cartItems = cartRepository.findByCustomerId(checkout.getCustomerId());
        }

        // Check Cart Empty
        if (cartItems == null || cartItems.isEmpty()) {
            throw new RuntimeException(
                    "Cart is empty. Please add products before checkout."
            );
        }

        System.out.println("\n========== CHECKOUT START ==========");
        System.out.println(
                "Customer ID: " + checkout.getCustomerId()
        );
        System.out.println(
                "Cart Items Count: " + cartItems.size()
        );

        // Calculate Total From Cart
        Double calculatedTotal = 0.0;

        for (Cart cart : cartItems) {

            Product product = cart.getProduct();

            // Check Product
            if (product == null) {
                throw new RuntimeException(
                        "Product not found in cart. Cart ID: "
                        + cart.getId()
                );
            }

            // Debug: Check actual product stored in cart
            System.out.println("\n--- CART PRODUCT DEBUG ---");
            System.out.println("Cart ID: " + cart.getId());
            System.out.println("Product ID: " + product.getId());
            System.out.println(
                    "Product Name: " + product.getProductName()
            );
            System.out.println(
                    "Product Price: " + product.getPrice()
            );
            System.out.println(
                    "Cart Quantity: " + cart.getQuantity()
            );
            System.out.println("--------------------------");

            // Check Quantity
            if (cart.getQuantity() == null ||
                cart.getQuantity() <= 0) {

                throw new RuntimeException(
                        "Invalid cart quantity for product: "
                        + product.getProductName()
                );
            }

            // Check Stock
            if (product.getQuantity() == null ||
                product.getQuantity() < cart.getQuantity()) {

                throw new RuntimeException(
                        "Insufficient stock for product: "
                        + product.getProductName()
                );
            }

            // Check Price
            if (product.getPrice() == null) {
                throw new RuntimeException(
                        "Product price not available: "
                        + product.getProductName()
                );
            }

            // Calculate Total
            calculatedTotal =
                    calculatedTotal
                    + (product.getPrice() * cart.getQuantity());
        }

        // Create Order
        Order order = new Order();

        order.setCustomerId(checkout.getCustomerId());
        order.setTotalAmount(calculatedTotal);
        order.setPaymentMethod(checkout.getPaymentMethod());
        order.setDeliveryAddress(checkout.getDeliveryAddress());

        // Save Order
        Order savedOrder = orderService.saveOrder(order);

        if (savedOrder == null || savedOrder.getId() == null) {
            throw new RuntimeException(
                    "Order could not be saved."
            );
        }

        notificationService.notifyAdmins("New Order Received",
                "A new customer order #" + savedOrder.getId() + " has been placed.", "ORDER");

        System.out.println("\n========== ORDER CREATED ==========");
        System.out.println("Order ID: " + savedOrder.getId());
        System.out.println(
                "Order Total: " + savedOrder.getTotalAmount()
        );

        // Create Order Items + Reduce Stock. Notify each seller account once per order.
        Set<Long> notifiedFarmerUserIds = new LinkedHashSet<>();
        for (Cart cart : cartItems) {

            Product product = cart.getProduct();

            if (product == null) {
                throw new RuntimeException(
                        "Product not found for cart ID: "
                        + cart.getId()
                );
            }

            // Debug: Verify product before saving OrderItem
            System.out.println("\n========== ORDER ITEM DEBUG ==========");
            System.out.println(
                    "Order ID: " + savedOrder.getId()
            );
            System.out.println("Cart ID: " + cart.getId());
            System.out.println(
                    "Product ID: " + product.getId()
            );
            System.out.println(
                    "Product Name: " + product.getProductName()
            );
            System.out.println(
                    "Quantity: " + cart.getQuantity()
            );
            System.out.println(
                    "Unit Price: " + product.getPrice()
            );
            System.out.println("======================================");

            // Create Order Item
            OrderItem orderItem = new OrderItem();

            orderItem.setOrderId(savedOrder.getId());

            // Preserve the exact product associated with this cart item
            orderItem.setProduct(product);

            orderItem.setQuantity(cart.getQuantity());
            orderItem.setPrice(product.getPrice());

            // Save OrderItem
            OrderItem savedOrderItem =
                    orderItemRepository.save(orderItem);

            System.out.println(
                    "Saved OrderItem ID: " + savedOrderItem.getId()
            );
            System.out.println(
                    "Saved OrderItem Product ID: "
                    + savedOrderItem.getProduct().getId()
            );

            // Notify the farmer's LOGIN USER account (farmers.user_id), not the farmer row ID.
            if (product.getFarmer() != null
                    && product.getFarmer().getUserId() != null) {
                Long farmerUserId = product.getFarmer().getUserId();
                if (notifiedFarmerUserIds.add(farmerUserId)) {
                    notificationService.orderReceivedByFarmer(
                            farmerUserId,
                            savedOrder.getId(),
                            product.getProductName()
                    );
                }
            }

            // Reduce Product Stock
            product.setQuantity(
                    product.getQuantity()
                    - cart.getQuantity()
            );

            productRepository.save(product);
        }

        // Save generated Order ID inside Checkout
        checkout.setOrderId(savedOrder.getId());

        // Set calculated total inside Checkout
        checkout.setTotalAmount(calculatedTotal);

        // Payment Status
        if (checkout.getPaymentStatus() == null ||
            checkout.getPaymentStatus().isBlank()) {

            if ("COD".equalsIgnoreCase(
                    checkout.getPaymentMethod())) {

                checkout.setPaymentStatus("PENDING");

            } else if ("DEMO_ONLINE".equalsIgnoreCase(
                    checkout.getPaymentMethod())) {

                checkout.setPaymentStatus("PAID");

            } else {

                checkout.setPaymentStatus("PENDING");
            }
        }

        // Order Status
        if (checkout.getOrderStatus() == null ||
            checkout.getOrderStatus().isBlank()) {

            checkout.setOrderStatus("PLACED");
        }

        // Checkout Date
        if (checkout.getCheckoutDate() == null) {
            checkout.setCheckoutDate(LocalDateTime.now());
        }

        // Save Checkout
        Checkout savedCheckout =
                checkoutRepository.save(checkout);

        // OrderService.saveOrder(saved order) already creates the customer-facing
        // Order Placed notification. Do not create a second copy here.

        // Clear saved cart only for a regular cart checkout. Buy Now must preserve it.
        if (!buyNow) {
            for (Cart cart : cartItems) {
                cartRepository.delete(cart);
            }
        }

        System.out.println("\n========== CHECKOUT SUCCESS ==========");
        System.out.println(
                "Order ID: " + savedOrder.getId()
        );
        System.out.println(
                "Checkout ID: " + savedCheckout.getId()
        );
        System.out.println(
                "Customer ID: " + savedCheckout.getCustomerId()
        );
        System.out.println(
                "Total Amount: " + calculatedTotal
        );
        System.out.println("======================================\n");

        return savedCheckout;
    }

    // Get All Checkouts
    public List<Checkout> getAllCheckouts() {
        return checkoutRepository.findAll();
    }

    // Get Checkout By ID
    public Checkout getCheckoutById(Long id) {
        return checkoutRepository
                .findById(id)
                .orElse(null);
    }

    // Get Checkouts By Customer
    public List<Checkout> getByCustomerId(Long customerId) {
        return checkoutRepository
                .findByCustomerId(customerId);
    }

    // Get Checkouts By Payment Status
    public List<Checkout> getByPaymentStatus(
            String paymentStatus) {

        return checkoutRepository
                .findByPaymentStatus(paymentStatus);
    }

    // Get Checkouts By Order Status
    public List<Checkout> getByOrderStatus(
            String orderStatus) {

        return checkoutRepository
                .findByOrderStatus(orderStatus);
    }

    // Update Payment Status
    public Checkout updatePaymentStatus(
            Long id,
            String paymentStatus) {

        Checkout checkout =
                checkoutRepository
                        .findById(id)
                        .orElse(null);

        if (checkout == null) {
            return null;
        }

        checkout.setPaymentStatus(paymentStatus);

        return checkoutRepository.save(checkout);
    }

    // Update Order Status
    public Checkout updateOrderStatus(
            Long id,
            String orderStatus) {

        Checkout checkout =
                checkoutRepository
                        .findById(id)
                        .orElse(null);

        if (checkout == null) {
            return null;
        }
        if (orderStatus == null || orderStatus.isBlank()) {
            throw new IllegalArgumentException("Order status cannot be empty.");
        }

        String oldStatus = checkout.getOrderStatus();
        String normalizedOldStatus = (oldStatus == null || oldStatus.isBlank())
                ? "PLACED" : oldStatus.trim().toUpperCase(java.util.Locale.ROOT)
                        .replace('-', '_').replace(' ', '_');
        String normalizedNewStatus = OrderStatusRules.validateTransition(
                normalizedOldStatus, orderStatus);
        checkout.setOrderStatus(normalizedNewStatus);
        Checkout saved = checkoutRepository.save(checkout);

        // Notify the owning customer only when the persisted status actually changes.
        if (!normalizedNewStatus.equalsIgnoreCase(normalizedOldStatus)) {
            Long customerId = saved.getCustomerId();
            Long orderId = saved.getOrderId() != null ? saved.getOrderId() : saved.getId();
            if (customerId != null && orderId != null) {
                switch (normalizedNewStatus) {
                    case "CONFIRMED":
                        notificationService.orderConfirmed(customerId, orderId);
                        break;
                    case "PACKED":
                        notificationService.orderPacked(customerId, orderId);
                        break;
                    case "SHIPPED":
                        notificationService.orderShipped(customerId, orderId);
                        break;
                    case "OUT_FOR_DELIVERY":
                        notificationService.orderOutForDelivery(customerId, orderId);
                        break;
                    case "DELIVERED":
                        notificationService.orderDelivered(customerId, orderId);
                        break;
                    case "CANCELLED":
                        notificationService.orderCancelled(customerId, orderId);
                        break;
                    default:
                        break;
                }
            }
        }
        return saved;
    }

    // Delete Checkout
    public boolean deleteCheckout(Long id) {

        if (!checkoutRepository.existsById(id)) {
            return false;
        }

        checkoutRepository.deleteById(id);

        return true;
    }
}
