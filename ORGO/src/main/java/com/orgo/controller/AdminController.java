package com.orgo.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.orgo.entity.Admin;
import com.orgo.service.AdminService;

@RestController
@RequestMapping("/api/admins")
@CrossOrigin
public class AdminController {

    private final AdminService adminService;

    public AdminController(AdminService adminService) {
        this.adminService = adminService;
    }

    @PostMapping
    public ResponseEntity<Admin> createAdmin(
            @RequestBody Admin admin) {

        Admin savedAdmin = adminService.saveAdmin(admin);

        return ResponseEntity.ok(savedAdmin);
    }

    @GetMapping
    public ResponseEntity<List<Admin>> getAllAdmins() {

        return ResponseEntity.ok(
                adminService.getAllAdmins()
        );
    }

    @GetMapping("/{id}")
    public ResponseEntity<Admin> getAdminById(
            @PathVariable Long id) {

        Admin admin = adminService.getAdminById(id);

        if (admin != null) {
            return ResponseEntity.ok(admin);
        }

        return ResponseEntity.notFound().build();
    }

    @GetMapping("/user/{userId}")
    public ResponseEntity<Admin> getAdminByUserId(
            @PathVariable Long userId) {

        Admin admin =
                adminService.getAdminByUserId(userId);

        if (admin != null) {
            return ResponseEntity.ok(admin);
        }

        return ResponseEntity.notFound().build();
    }

    @PutMapping("/{id}")
    public ResponseEntity<Admin> updateAdmin(
            @PathVariable Long id,
            @RequestBody Admin admin) {

        Admin updatedAdmin =
                adminService.updateAdmin(id, admin);

        if (updatedAdmin != null) {
            return ResponseEntity.ok(updatedAdmin);
        }

        return ResponseEntity.notFound().build();
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteAdmin(
            @PathVariable Long id) {

        boolean deleted =
                adminService.deleteAdmin(id);

        if (deleted) {
            return ResponseEntity.noContent().build();
        }

        return ResponseEntity.notFound().build();
    }
}