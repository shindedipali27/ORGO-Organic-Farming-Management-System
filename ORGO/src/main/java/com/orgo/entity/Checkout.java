package com.orgo.entity;

import java.time.LocalDateTime;

import jakarta.persistence.*;

@Entity
@Table(name = "checkouts")
public class Checkout {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long customerId;

    private Double totalAmount;

    private String deliveryAddress;

    private String paymentMethod;

    private String paymentStatus;

    private String orderStatus;

    private Long orderId;

    private LocalDateTime checkoutDate;

    // Request-only fields used by Buy Now; they are not persisted in the checkouts table.
    @Transient
    private Long buyNowProductId;

    @Transient
    private Integer buyNowQuantity;

    public Checkout() {
    }

    public Checkout(Long id,
                    Long customerId,
                    Double totalAmount,
                    String deliveryAddress,
                    String paymentMethod,
                    String paymentStatus,
                    String orderStatus,
                    Long orderId,
                    LocalDateTime checkoutDate) {

        this.id = id;
        this.customerId = customerId;
        this.totalAmount = totalAmount;
        this.deliveryAddress = deliveryAddress;
        this.paymentMethod = paymentMethod;
        this.paymentStatus = paymentStatus;
        this.orderStatus = orderStatus;
        this.orderId = orderId;
        this.checkoutDate = checkoutDate;
    }

    // Getters and Setters

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getCustomerId() {
        return customerId;
    }

    public void setCustomerId(Long customerId) {
        this.customerId = customerId;
    }

    public Double getTotalAmount() {
        return totalAmount;
    }

    public void setTotalAmount(Double totalAmount) {
        this.totalAmount = totalAmount;
    }

    public String getDeliveryAddress() {
        return deliveryAddress;
    }

    public void setDeliveryAddress(String deliveryAddress) {
        this.deliveryAddress = deliveryAddress;
    }

    public String getPaymentMethod() {
        return paymentMethod;
    }

    public void setPaymentMethod(String paymentMethod) {
        this.paymentMethod = paymentMethod;
    }

    public String getPaymentStatus() {
        return paymentStatus;
    }

    public void setPaymentStatus(String paymentStatus) {
        this.paymentStatus = paymentStatus;
    }

    public String getOrderStatus() {
        return orderStatus;
    }

    public void setOrderStatus(String orderStatus) {
        this.orderStatus = orderStatus;
    }

    public Long getOrderId() {
        return orderId;
    }

    public void setOrderId(Long orderId) {
        this.orderId = orderId;
    }

    public LocalDateTime getCheckoutDate() {
        return checkoutDate;
    }

    public void setCheckoutDate(LocalDateTime checkoutDate) {
        this.checkoutDate = checkoutDate;
    }

    public Long getBuyNowProductId() {
        return buyNowProductId;
    }

    public void setBuyNowProductId(Long buyNowProductId) {
        this.buyNowProductId = buyNowProductId;
    }

    public Integer getBuyNowQuantity() {
        return buyNowQuantity;
    }

    public void setBuyNowQuantity(Integer buyNowQuantity) {
        this.buyNowQuantity = buyNowQuantity;
    }
}