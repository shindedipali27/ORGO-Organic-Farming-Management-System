package com.orgo.service;

import java.util.List;

import org.springframework.stereotype.Service;

import com.orgo.entity.Admin;
import com.orgo.repository.AdminRepository;

@Service
public class AdminService {

    private final AdminRepository adminRepository;

    public AdminService(AdminRepository adminRepository) {
        this.adminRepository = adminRepository;
    }

    public Admin saveAdmin(Admin admin) {
        return adminRepository.save(admin);
    }

    public List<Admin> getAllAdmins() {
        return adminRepository.findAll();
    }

    public Admin getAdminById(Long id) {
        return adminRepository.findById(id).orElse(null);
    }

    public Admin getAdminByUserId(Long userId) {
        return adminRepository.findByUserId(userId);
    }

    public Admin updateAdmin(Long id, Admin admin) {

        Admin existingAdmin =
                adminRepository.findById(id).orElse(null);

        if (existingAdmin == null) {
            return null;
        }

        existingAdmin.setUserId(admin.getUserId());
        existingAdmin.setFullName(admin.getFullName());
        existingAdmin.setPhone(admin.getPhone());

        return adminRepository.save(existingAdmin);
    }

    public boolean deleteAdmin(Long id) {

        if (!adminRepository.existsById(id)) {
            return false;
        }

        adminRepository.deleteById(id);
        return true;
    }
}