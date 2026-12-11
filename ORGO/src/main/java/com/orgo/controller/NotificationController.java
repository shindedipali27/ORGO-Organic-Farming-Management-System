package com.orgo.controller;

import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import com.orgo.entity.Notification;
import com.orgo.entity.User;
import com.orgo.service.NotificationService;
import com.orgo.service.UserService;

@RestController
@RequestMapping("/api/notifications")
@CrossOrigin
public class NotificationController {

    private final NotificationService notificationService;
    private final UserService userService;

    public NotificationController(
            NotificationService notificationService,
            UserService userService) {

        this.notificationService = notificationService;
        this.userService = userService;
    }

    // =====================================================
    // GET CURRENT LOGGED-IN USER
    // =====================================================

    private User currentUser(Authentication authentication) {

        if (authentication == null
                || !authentication.isAuthenticated()
                || "anonymousUser".equals(
                        String.valueOf(authentication.getPrincipal()))) {

            return null;
        }

        User user =
                userService.findByUsername(authentication.getName());

        if (user == null) {
            user = userService.findByEmail(authentication.getName());
        }

        return user;
    }

    // =====================================================
    // GET MY NOTIFICATIONS
    // GET /api/notifications/mine
    // =====================================================

    @GetMapping("/mine")
    public ResponseEntity<?> getMyNotifications(
            Authentication authentication) {

        User user = currentUser(authentication);

        if (user == null) {
            return ResponseEntity
                    .status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of(
                            "message",
                            "Please log in to view notifications."
                    ));
        }

        List<Notification> notifications =
                notificationService.getNotificationsByUserId(user.getId());

        long unreadCount =
                notificationService.getUnreadCount(user.getId());

        return ResponseEntity.ok(
                Map.of(
                        "notifications", notifications,
                        "unreadCount", unreadCount
                )
        );
    }

    // =====================================================
    // MARK ALL MY NOTIFICATIONS AS READ
    // PUT /api/notifications/mine/read-all
    // =====================================================

    @PutMapping("/mine/read-all")
    public ResponseEntity<?> markAllMyNotificationsRead(
            Authentication authentication) {

        User user = currentUser(authentication);

        if (user == null) {
            return ResponseEntity
                    .status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of(
                            "message",
                            "Please log in to update notifications."
                    ));
        }

        notificationService.markAllAsRead(user.getId());

        return ResponseEntity.ok(
                Map.of(
                        "message",
                        "All notifications marked as read.",
                        "unreadCount", 0
                )
        );
    }

    // =====================================================
    // MARK ONE MY NOTIFICATION AS READ
    // PUT /api/notifications/mine/{id}/read
    // =====================================================

    @PutMapping("/mine/{id}/read")
    public ResponseEntity<?> markMyNotificationRead(
            @PathVariable Long id,
            Authentication authentication) {

        User user = currentUser(authentication);

        if (user == null) {
            return ResponseEntity
                    .status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of(
                            "message",
                            "Please log in to update notifications."
                    ));
        }

        Notification updated =
                notificationService.markAsRead(id, user.getId());

        if (updated == null) {
            return ResponseEntity.notFound().build();
        }

        return ResponseEntity.ok(updated);
    }

    // =====================================================
    // CREATE NOTIFICATION
    // POST /api/notifications
    // =====================================================

    @PostMapping
    public ResponseEntity<Notification> createNotification(
            @RequestBody Notification notification) {

        Notification saved =
                notificationService.saveNotification(notification);

        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    // =====================================================
    // GET ALL NOTIFICATIONS
    // GET /api/notifications
    // =====================================================

    @GetMapping
    public ResponseEntity<List<Notification>> getAllNotifications() {

        return ResponseEntity.ok(
                notificationService.getAllNotifications()
        );
    }

    // =====================================================
    // GET NOTIFICATION BY ID
    // GET /api/notifications/{id}
    // =====================================================

    @GetMapping("/{id}")
    public ResponseEntity<Notification> getNotificationById(
            @PathVariable Long id) {

        Notification notification =
                notificationService.getNotificationById(id);

        if (notification != null) {
            return ResponseEntity.ok(notification);
        }

        return ResponseEntity.notFound().build();
    }

    // =====================================================
    // GET NOTIFICATIONS BY USER ID
    // GET /api/notifications/user/{userId}
    // =====================================================

    @GetMapping("/user/{userId}")
    public ResponseEntity<List<Notification>> getNotificationsByUserId(
            @PathVariable Long userId) {

        return ResponseEntity.ok(
                notificationService.getNotificationsByUserId(userId)
        );
    }

    // =====================================================
    // UPDATE NOTIFICATION
    // PUT /api/notifications/{id}
    // =====================================================

    @PutMapping("/{id}")
    public ResponseEntity<Notification> updateNotification(
            @PathVariable Long id,
            @RequestBody Notification notification) {

        Notification updated =
                notificationService.updateNotification(id, notification);

        if (updated != null) {
            return ResponseEntity.ok(updated);
        }

        return ResponseEntity.notFound().build();
    }

    // =====================================================
    // DELETE MY NOTIFICATION
    // DELETE /api/notifications/mine/{id}
    // =====================================================

    @DeleteMapping("/mine/{id}")
    public ResponseEntity<Void> deleteMyNotification(
            @PathVariable Long id,
            Authentication authentication) {

        User user = currentUser(authentication);
        if (user == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }

        boolean deleted = notificationService.deleteNotification(id, user.getId());
        return deleted
                ? ResponseEntity.noContent().build()
                : ResponseEntity.notFound().build();
    }

    // =====================================================
    // DELETE NOTIFICATION
    // DELETE /api/notifications/{id}
    // =====================================================

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteNotification(
            @PathVariable Long id) {

        boolean deleted =
                notificationService.deleteNotification(id);

        if (deleted) {
            return ResponseEntity.noContent().build();
        }

        return ResponseEntity.notFound().build();
    }
}