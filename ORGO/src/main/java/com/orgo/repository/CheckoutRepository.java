package com.orgo.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.orgo.entity.Checkout;

@Repository
public interface CheckoutRepository extends JpaRepository<Checkout, Long> {

    List<Checkout> findByCustomerId(Long customerId);

    List<Checkout> findByPaymentStatus(String paymentStatus);

    List<Checkout> findByOrderStatus(String orderStatus);
}