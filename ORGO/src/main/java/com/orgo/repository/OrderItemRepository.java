package com.orgo.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.time.LocalDateTime;

import com.orgo.entity.OrderItem;

@Repository
public interface OrderItemRepository extends JpaRepository<OrderItem, Long> {

    List<OrderItem> findByOrderId(Long orderId);

    List<OrderItem> findByProductFarmerId(Long farmerId);

    @Query("select oi from OrderItem oi, Order o " +
           "where oi.orderId = o.id " +
           "and oi.product.farmer.id = :farmerId " +
           "and upper(o.orderStatus) = 'DELIVERED' " +
           "and o.orderDate >= :start and o.orderDate < :end")
    List<OrderItem> findDeliveredItemsForFarmerBetween(
            @Param("farmerId") Long farmerId,
            @Param("start") LocalDateTime start,
            @Param("end") LocalDateTime end);

    @Query("select o.orderDate, oi.quantity, oi.price from OrderItem oi, Order o " +
           "where oi.orderId = o.id and oi.product.farmer.id = :farmerId " +
           "and upper(o.orderStatus) = 'DELIVERED' " +
           "and o.orderDate >= :start and o.orderDate < :end")
    List<Object[]> findDeliveredSalesRows(@Param("farmerId") Long farmerId,
            @Param("start") LocalDateTime start, @Param("end") LocalDateTime end);

    List<OrderItem> findByProductFarmerIdAndOrderIdIn(
            Long farmerId,
            List<Long> orderIds
    );
}